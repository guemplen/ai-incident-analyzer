import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  MAX_LOG_BYTES,
  MAX_LOG_LINES,
  reportSchema,
  type AnalysisResponse,
} from "../shared/schema";
import { samples } from "./samples";

const responseSchema = z.object({
  report: reportSchema,
  meta: z.object({
    model: z.string(),
    redacted: z.boolean(),
    lineCount: z.number().int(),
  }),
});
const severityLabels = {
  low: "Низкая",
  medium: "Средняя",
  high: "Высокая",
  critical: "Критическая",
  unknown: "Недостаточно данных",
};
type Health = "checking" | "configured" | "unconfigured" | "unavailable";

function inputError(value: string): string | null {
  if (!value.trim()) return "Добавьте искусственные логи или выберите пример.";
  if (new TextEncoder().encode(value).length > MAX_LOG_BYTES)
    return "Текст превышает 64 КиБ. Сократите его перед отправкой.";
  if (value.replace(/\r\n?/g, "\n").split("\n").length > MAX_LOG_LINES)
    return "В логе больше 1000 строк. Отправьте меньший фрагмент.";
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

function Report({ result }: { result: AnalysisResponse }) {
  const { report, meta } = result;
  return (
    <div className="report-body">
      <p className="report-summary">{report.summary}</p>
      <span className={`severity severity-${report.severity.level}`}>
        Критичность: {severityLabels[report.severity.level]}
      </span>
      <p className="report-rationale">{report.severity.rationale}</p>
      <section className="report-section">
        <h3>Наблюдения из логов</h3>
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
          <p>Подтверждённые наблюдения не выделены.</p>
        )}
      </section>
      <section className="report-section">
        <h3>Доказательства</h3>
        {report.evidence.length ? (
          report.evidence.map((item) => (
            <div className="evidence" key={item.id}>
              <small>
                [{item.id}] · Строка {item.line} маскированного лога
              </small>
              <pre>{item.quote}</pre>
            </div>
          ))
        ) : (
          <p>Доказательства отсутствуют.</p>
        )}
      </section>
      <section className="report-section">
        <h3>Возможные причины · гипотезы</h3>
        {report.hypotheses.length ? (
          report.hypotheses.map((item, index) => (
            <div key={index}>
              <p>
                <strong>{item.cause}</strong>
                <EvidenceRefs ids={item.evidenceIds} />
              </p>
              <p className="help">Как проверить: {item.verification}</p>
            </div>
          ))
        ) : (
          <p>Данных недостаточно для обоснованных гипотез.</p>
        )}
      </section>
      {report.missingInformation.length > 0 && (
        <section className="report-section">
          <h3>Чего не хватает для вывода</h3>
          <ul>
            {report.missingInformation.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="report-section">
        <h3>Рекомендуемая диагностика</h3>
        {report.diagnostics.length ? (
          <ul>
            {report.diagnostics.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        ) : (
          <p>Дополнительные проверки не предложены.</p>
        )}
      </section>
      <section className="report-section">
        <h3>Возможные способы устранения</h3>
        {report.remediation.length ? (
          report.remediation.map((item, index) => (
            <div key={index}>
              <p>
                <strong>{item.action}</strong>
              </p>
              <p>Условие применения: {item.condition}</p>
              <p className="help">Риски: {item.risks}</p>
            </div>
          ))
        ) : (
          <p>Действия по устранению не предложены.</p>
        )}
      </section>
      <p className="report-meta">
        Модель: {meta.model} · Обработано строк: {meta.lineCount}
        <br />
        {meta.redacted
          ? "Обнаруженные чувствительные данные замаскированы."
          : "Маскирование не обнаружило известных шаблонов секретов."}{" "}
        Это не гарантия отсутствия секретов.
      </p>
      <p className="privacy-note">
        Проверка цитат подтверждает их наличие в логе, но не причинность.
        Проверьте рекомендации перед применением. Команды автоматически не
        выполняются.
      </p>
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
            link.download = "incident-report.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          Скачать JSON
        </button>
      </div>
    </div>
  );
}

export default function App() {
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
    const validation = inputError(logs);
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
        body: JSON.stringify({ logs }),
        signal: controller.signal,
      });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error(
          "Сервер вернул ответ, который не удалось прочитать. Проверьте работу API.",
        );
      }
      if (!response.ok) {
        const failure = z
          .object({ error: z.object({ message: z.string().max(1000) }) })
          .safeParse(body);
        throw new Error(
          failure.success
            ? failure.data.error.message
            : `Ошибка API (HTTP ${response.status}). Попробуйте позже.`,
        );
      }
      const parsed = responseSchema.safeParse(body);
      if (!parsed.success)
        throw new Error(
          "Ответ сервера не соответствует формату отчёта. Результат не отображён.",
        );
      setResult(parsed.data);
    } catch (caught) {
      if (controller.signal.aborted)
        setError(
          timedOut
            ? "Время ожидания истекло. Результат не получен; квота провайдера могла быть использована."
            : "Ожидание отменено. Запрос мог уже дойти до Gemini и использовать квоту.",
        );
      else
        setError(
          caught instanceof TypeError
            ? "Не удалось связаться с сервером. Проверьте, что приложение запущено."
            : caught instanceof Error
              ? caught.message
              : "Не удалось выполнить анализ.",
        );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
      request.current = null;
    }
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_LOG_BYTES) {
      setError("Файл превышает 64 КиБ. Выберите меньший текстовый файл.");
      return;
    }
    try {
      const value = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (value.includes("\0")) throw new Error("binary");
      const validation = inputError(value);
      if (validation) {
        setError(validation);
        return;
      }
      updateLogs(value);
    } catch {
      setError(
        "Не удалось прочитать файл. Нужен обычный текстовый файл в UTF-8.",
      );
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
        <span className="badge">Учебный прототип</span>
      </header>
      <main>
        <section className="hero">
          <p className="eyebrow">Диагностика с опорой на данные</p>
          <h1>
            От логов — к обоснованным
            <br />
            гипотезам.
          </h1>
          <p>
            Найдите признаки инцидента, проверьте доказательства и получите план
            диагностики. Модель предлагает причины — окончательный вывод
            остаётся за вами.
          </p>
        </section>
        <div className="workspace">
          <section className="panel" aria-labelledby="input-title">
            <div className="panel-header">
              <h2 id="input-title">Исходные логи</h2>
              <span className="step">Ввод данных</span>
            </div>
            <div className="panel-body">
              <span className="field-label">
                Попробуйте искусственный инцидент
              </span>
              <div className="samples">
                {samples.map((sample) => (
                  <button
                    className="sample"
                    key={sample.id}
                    type="button"
                    disabled={loading}
                    onClick={() => updateLogs(sample.logs)}
                  >
                    <strong>{sample.title}</strong>
                    <span>{sample.description}</span>
                  </button>
                ))}
              </div>
              <label className="field-label" htmlFor="logs">
                Текст лога
              </label>
              <textarea
                className="editor"
                id="logs"
                value={logs}
                disabled={loading}
                spellCheck={false}
                aria-describedby="log-limits privacy-notice"
                placeholder={
                  "Вставьте искусственные логи или выберите пример выше…\n\n2026-11-29T10:00:02Z app ERROR …"
                }
                onChange={(event) => updateLogs(event.target.value)}
              />
              <div className="editor-info" id="log-limits">
                <span>
                  {lines} / {MAX_LOG_LINES} строк · {(bytes / 1024).toFixed(1)}{" "}
                  / 64 КиБ
                </span>
                <span>UTF-8 · .log или .txt</span>
              </div>
              {error && (
                <div className="error" role="alert">
                  <strong>Анализ не завершён</strong>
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
                  {loading ? "Анализируем…" : "Проанализировать логи"}
                </button>
                {loading ? (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => request.current?.abort()}
                  >
                    Отменить
                  </button>
                ) : (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => fileInput.current?.click()}
                  >
                    Загрузить файл
                  </button>
                )}
                <input
                  className="file-input"
                  ref={fileInput}
                  type="file"
                  accept=".txt,.log,text/plain"
                  aria-label="Загрузить текстовый лог UTF-8"
                  disabled={loading}
                  onChange={(event) => {
                    void readFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </div>
              <p className="privacy-note" id="privacy-notice">
                Только искусственные данные. После нажатия текст отправляется
                серверу, маскируется по известным шаблонам и передаётся Google
                Gemini. Маскирование не гарантирует удаления всех секретов.
              </p>
              <p className="help" role="status">
                {health === "checking"
                  ? "Проверяем подключение к серверу…"
                  : health === "configured"
                    ? "Ключ задан на сервере. Доступность модели и квота проверяются при запросе."
                    : health === "unconfigured"
                      ? "Gemini не настроен: добавьте ключ в серверный .env и перезапустите приложение. Не вводите ключ в логи."
                      : "Сервер недоступен. Проверьте запуск Express."}
              </p>
            </div>
          </section>
          <section
            className="panel"
            aria-labelledby="report-title"
            aria-busy={loading}
          >
            <div className="panel-header">
              <h2 id="report-title">Отчёт об инциденте</h2>
              <span className="step">
                {result ? "Результат Gemini" : "Ожидание анализа"}
              </span>
            </div>
            {result ? (
              <Report result={result} />
            ) : (
              <div className="empty-state" role="status">
                {loading ? (
                  <>
                    <div className="loading-orbit" aria-hidden="true" />
                    <h3>Проверяем признаки инцидента</h3>
                    <p>
                      Gemini формирует отчёт. Затем сервер проверит структуру
                      ответа и цитаты из логов.
                    </p>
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
                    <h3>Сначала — данные, затем выводы</h3>
                    <p>
                      Добавьте логи и запустите анализ. Здесь появятся
                      наблюдения, проверяемые цитаты и возможные причины.
                    </p>
                    <div className="empty-features">
                      <span>Доказательства из строк</span>
                      <span>Явные гипотезы</span>
                      <span>План диагностики</span>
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
        <span>AI может ошибаться. Проверяйте выводы по исходным данным.</span>
      </footer>
    </div>
  );
}
