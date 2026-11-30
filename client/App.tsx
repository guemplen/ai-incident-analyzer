import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  MAX_LOG_BYTES,
  MAX_LOG_LINES,
  reportSchema,
  languageSchema,
  type Language,
  type AnalysisResponse,
} from "../shared/schema";
import { samples } from "./samples";
import {
  translations,
  apiErrorMessage,
  initialLanguagePreference,
  readBrowserLanguages,
  resolveLanguagePreference,
  LANGUAGE_STORAGE_KEY,
  type LanguagePreference,
} from "./i18n";

const responseSchema = z.object({
  report: reportSchema,
  meta: z.object({
    model: z.string(),
    redacted: z.boolean(),
    lineCount: z.number().int(),
    language: languageSchema,
  }),
});
type Health = "checking" | "configured" | "unconfigured" | "unavailable";

function inputError(value: string, language: Language): string | null {
  const t = translations[language];
  if (!value.trim()) return t.emptyLogs;
  if (new TextEncoder().encode(value).length > MAX_LOG_BYTES)
    return t.textTooLarge;
  if (value.replace(/\r\n?/g, "\n").split("\n").length > MAX_LOG_LINES)
    return t.tooManyLines;
  return null;
}

function EvidenceRefs({ ids }: { ids: string[] }) {
  return (
    <>
      {ids.map((id) => (
        <span className="evidence-ref" key={id}>
          [{id}]
        </span>
      ))}
    </>
  );
}

function Report({
  result,
  language,
}: {
  result: AnalysisResponse;
  language: Language;
}) {
  const t = translations[language];
  const { report, meta } = result;
  return (
    <div className="report-body">
      <p className="report-summary">{report.summary}</p>
      <span className={`severity severity-${report.severity.level}`}>
        {t.severityTitle}: {t.severity[report.severity.level]}
      </span>
      <p className="report-rationale">{report.severity.rationale}</p>
      <section className="report-section">
        <h3>{t.observationsTitle}</h3>
        {report.observations.length ? (
          <ul>
            {report.observations.map((item, index) => (
              <li key={index}>
                {item.description}
                <EvidenceRefs ids={item.evidenceIds} />
              </li>
            ))}
          </ul>
        ) : (
          <p>{t.noObservations}</p>
        )}
      </section>
      <section className="report-section">
        <h3>{t.evidenceTitle}</h3>
        {report.evidence.length ? (
          report.evidence.map((item) => (
            <div className="evidence" key={item.id}>
              <small>
                [{item.id}] · {t.evidenceLine} {item.line} {t.maskedLog}
              </small>
              <pre>{item.quote}</pre>
            </div>
          ))
        ) : (
          <p>{t.noEvidence}</p>
        )}
      </section>
      <section className="report-section">
        <h3>{t.hypothesesTitle}</h3>
        {report.hypotheses.length ? (
          report.hypotheses.map((item, index) => (
            <div key={index}>
              <p>
                <strong>{item.cause}</strong>
                <EvidenceRefs ids={item.evidenceIds} />
              </p>
              <p className="help">
                {t.verification}: {item.verification}
              </p>
            </div>
          ))
        ) : (
          <p>{t.noHypotheses}</p>
        )}
      </section>
      {report.missingInformation.length > 0 && (
        <section className="report-section">
          <h3>{t.missingTitle}</h3>
          <ul>
            {report.missingInformation.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="report-section">
        <h3>{t.diagnosticsTitle}</h3>
        {report.diagnostics.length ? (
          <ul>
            {report.diagnostics.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        ) : (
          <p>{t.noDiagnostics}</p>
        )}
      </section>
      <section className="report-section">
        <h3>{t.remediationTitle}</h3>
        {report.remediation.length ? (
          report.remediation.map((item, index) => (
            <div key={index}>
              <p>
                <strong>{item.action}</strong>
              </p>
              <p>
                {t.condition}: {item.condition}
              </p>
              <p className="help">
                {t.risks}: {item.risks}
              </p>
            </div>
          ))
        ) : (
          <p>{t.noRemediation}</p>
        )}
      </section>
      <p className="report-meta">
        {t.model}: {meta.model} · {t.processedLines}: {meta.lineCount}
        <br />
        {meta.redacted ? t.redacted : t.noRedactions} {t.maskingDisclaimer}
      </p>
      <p className="privacy-note">{t.reportDisclaimer}</p>
      <div className="result-actions">
        <button
          className="secondary"
          type="button"
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(result, null, 2)], {
                type: "application/json",
              }),
            );
            const link = document.createElement("a");
            link.href = url;
            link.download = `incident-report-${meta.language}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          {t.download}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [preference, setPreference] = useState<LanguagePreference>(
    initialLanguagePreference,
  );
  const [browserLanguages, setBrowserLanguages] =
    useState(readBrowserLanguages);
  const language = resolveLanguagePreference(preference, browserLanguages);
  const t = translations[language];
  const [logs, setLogs] = useState("");
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<Health>("checking");
  const request = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const bytes = new TextEncoder().encode(logs).length;
  const lines = logs ? logs.replace(/\r\n?/g, "\n").split("\n").length : 0;

  useEffect(() => {
    document.documentElement.lang = language;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t.heroDescription);
    setResult(null);
    setError("");
  }, [language, t.heroDescription]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, preference);
    } catch {
      /* Language selection remains usable without storage. */
    }
  }, [preference]);

  useEffect(() => {
    const refreshBrowserLanguages = () => {
      // A response must remain associated with the language it requested.
      // Browser changes during an active request are picked up in finally.
      if (!request.current) setBrowserLanguages(readBrowserLanguages());
    };
    window.addEventListener("languagechange", refreshBrowserLanguages);
    return () =>
      window.removeEventListener("languagechange", refreshBrowserLanguages);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("health");
        const body = await response.json();
        setHealth(body.configured === true ? "configured" : "unconfigured");
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth("unavailable");
      });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, []);

  function updateLogs(value: string) {
    setLogs(value);
    setResult(null);
    setError("");
  }

  async function analyze() {
    const validation = inputError(logs, language);
    if (validation) {
      setError(validation);
      return;
    }
    setError("");
    setResult(null);
    setLoading(true);
    const controller = new AbortController();
    request.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 90_000);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs, language }),
        signal: controller.signal,
      });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error(t.responseUnreadable);
      }
      if (!response.ok) {
        const failure = z
          .object({ error: z.object({ code: z.string().max(100) }) })
          .safeParse(body);
        throw new Error(
          failure.success
            ? apiErrorMessage(language, failure.data.error.code)
            : t.analysisFailed,
        );
      }
      const parsed = responseSchema.safeParse(body);
      if (!parsed.success || parsed.data.meta.language !== language)
        throw new Error(t.responseInvalid);
      setResult(parsed.data);
    } catch (caught) {
      if (controller.signal.aborted)
        setError(timedOut ? t.timedOut : t.cancelled);
      else
        setError(
          caught instanceof TypeError
            ? t.networkError
            : caught instanceof Error
              ? caught.message
              : t.analysisFailed,
        );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
      request.current = null;
      setBrowserLanguages(readBrowserLanguages());
    }
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_LOG_BYTES) {
      setError(t.fileTooLarge);
      return;
    }
    try {
      const value = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (value.includes("\0")) throw new Error("binary");
      const validation = inputError(value, language);
      if (validation) {
        setError(validation);
        return;
      }
      updateLogs(value);
    } catch {
      setError(t.invalidFile);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">
            {"{›}"}
          </span>
          AI Incident Analyzer
        </div>
        <div className="header-controls">
          {/* <span className="badge">{t.badge}</span> */}
          <label className="language-control" htmlFor="language">
            <span>{t.language}</span>
            <select
              id="language"
              value={preference}
              disabled={loading}
              onChange={(event) => {
                if (loading) return;
                const value = event.target.value;
                if (
                  value === "auto" ||
                  languageSchema.safeParse(value).success
                ) {
                  setBrowserLanguages(readBrowserLanguages());
                  setPreference(value as LanguagePreference);
                  setResult(null);
                  setError("");
                }
              }}
            >
              <option value="auto">{t.browserLanguage}</option>
              <option value="ru">Русский</option>
              <option value="en">English</option>
              <option value="uk">Українська</option>
            </select>
          </label>
        </div>
      </header>
      <main>
        <section className="hero">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.heroTitle}</h1>
          <p>{t.heroDescription}</p>
        </section>
        <div className="workspace">
          <section className="panel" aria-labelledby="input-title">
            <div className="panel-header">
              <h2 id="input-title">{t.inputTitle}</h2>
              <span className="step">{t.inputStep}</span>
            </div>
            <div className="panel-body">
              <span className="field-label">{t.trySample}</span>
              <div className="samples">
                {samples.map((sample) => (
                  <button
                    className="sample"
                    key={sample.id}
                    type="button"
                    disabled={loading}
                    onClick={() => updateLogs(sample.logs)}
                  >
                    <strong>{t.samples[sample.id].title}</strong>
                    <span>{t.samples[sample.id].description}</span>
                  </button>
                ))}
              </div>
              <label className="field-label" htmlFor="logs">
                {t.logLabel}
              </label>
              <textarea
                className="editor"
                id="logs"
                value={logs}
                disabled={loading}
                spellCheck={false}
                aria-describedby="log-limits privacy-notice"
                placeholder={t.placeholder}
                onChange={(event) => updateLogs(event.target.value)}
              />
              <div className="editor-info" id="log-limits">
                <span>
                  {lines} / {MAX_LOG_LINES} {t.lines} ·{" "}
                  {(bytes / 1024).toFixed(1)} / 64 {t.kib}
                </span>
                <span>{t.fileTypes}</span>
              </div>
              {error && (
                <div className="error" role="alert">
                  <strong>{t.errorTitle}</strong>
                  {error}
                </div>
              )}
              <div className="input-actions">
                <button
                  className="primary"
                  type="button"
                  disabled={
                    loading ||
                    !logs.trim() ||
                    bytes > MAX_LOG_BYTES ||
                    lines > MAX_LOG_LINES
                  }
                  onClick={() => void analyze()}
                >
                  {loading && (
                    <span className="loading-spinner" aria-hidden="true" />
                  )}
                  {loading ? t.analyzing : t.analyze}
                </button>
                {loading ? (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => request.current?.abort()}
                  >
                    {t.cancel}
                  </button>
                ) : (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => fileInput.current?.click()}
                  >
                    {t.upload}
                  </button>
                )}
                <input
                  className="file-input"
                  ref={fileInput}
                  type="file"
                  accept=".txt,.log,text/plain"
                  aria-label={t.uploadLabel}
                  disabled={loading}
                  onChange={(event) => {
                    void readFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </div>
              <p className="privacy-note" id="privacy-notice">
                {t.privacy}
              </p>
              <p className="help" role="status">
                {health === "checking"
                  ? t.health.checking
                  : health === "configured"
                    ? t.health.configured
                    : health === "unconfigured"
                      ? t.health.unconfigured
                      : t.health.unavailable}
              </p>
            </div>
          </section>
          <section
            className="panel"
            aria-labelledby="report-title"
            aria-busy={loading}
          >
            <div className="panel-header">
              <h2 id="report-title">{t.reportTitle}</h2>
              <span className="step">
                {result ? t.resultStep : t.waitingStep}
              </span>
            </div>
            {result ? (
              <Report result={result} language={language} />
            ) : (
              <div className="empty-state" role="status">
                {loading ? (
                  <>
                    <div className="loading-orbit" aria-hidden="true" />
                    <h3>{t.loadingTitle}</h3>
                    <p>{t.loadingDescription}</p>
                  </>
                ) : (
                  <>
                    <div className="empty-icon" aria-hidden="true">
                      <svg
                        width="29"
                        height="33"
                        viewBox="0 0 29 33"
                        fill="none"
                      >
                        <path
                          d="M6 2h11l7 7v21H6V2Z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M17 2v8h7M10 16h10M10 21h10M10 26h6"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>
                    <h3>{t.emptyTitle}</h3>
                    <p>{t.emptyDescription}</p>
                    <div className="empty-features">
                      <span>{t.featureEvidence}</span>
                      <span>{t.featureHypotheses}</span>
                      <span>{t.featureDiagnostics}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
      <footer className="footer">
        <span>DevOps · NetDevOps · DevSecOps</span>
        <span>{t.footer}</span>
      </footer>
    </div>
  );
}
