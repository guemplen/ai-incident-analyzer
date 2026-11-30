import { ApiError } from "./errors.js";

export const MAX_LOG_BYTES = 64 * 1024;
export const MAX_LOG_LINES = 1000;

export function normalizeLogs(text: string): string {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!normalized.trim())
    throw new ApiError(400, "EMPTY_LOGS", "Введите непустые логи.");
  if (Buffer.byteLength(text, "utf8") > MAX_LOG_BYTES)
    throw new ApiError(413, "LOGS_TOO_LARGE", "Логи превышают 64 КиБ.");
  if (normalized.split("\n").length > MAX_LOG_LINES)
    throw new ApiError(
      413,
      "TOO_MANY_LINES",
      "Допускается не более 1000 строк.",
    );
  if (normalized.includes("\0"))
    throw new ApiError(
      400,
      "INVALID_LOGS",
      "Двоичные данные не поддерживаются. Используйте UTF-8 текст.",
    );
  return normalized;
}

// Маскируем известные форматы секретов. Неизвестные могут остаться в тексте.
export function redactLogs(text: string): { text: string; redactions: number } {
  let redactions = 0;
  const mask = (
    pattern: RegExp,
    replacement: string | ((...args: string[]) => string),
  ) => {
    text = text.replace(pattern, (...args: string[]) => {
      redactions += 1;
      return typeof replacement === "string"
        ? replacement
        : replacement(...args);
    });
  };
  // Сохраняем число строк, чтобы номера цитат не менялись после маскирования ключа.
  mask(
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    (match) =>
      match
        .split("\n")
        .map(() => "[REDACTED_PRIVATE_KEY]")
        .join("\n"),
  );
  mask(
    /\b(Bearer|Basic)\s+[A-Za-z0-9+/_=.-]+/gi,
    (match, kind) => `${kind} [REDACTED]`,
  );
  mask(
    /\b((?:api[_-]?key|password|passwd|pwd|secret|access[_-]?token|refresh[_-]?token|token|session(?:id)?)["']?\s*[=:]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s,;&]+)/gi,
    (match, prefix) => `${prefix}[REDACTED]`,
  );
  mask(
    /\b((?:set-cookie|cookie)\s*:\s*)[^\n]+/gi,
    (match, prefix) => `${prefix}[REDACTED_COOKIE]`,
  );
  mask(
    /\b(?:AIza[0-9A-Za-z_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]+|AKIA[A-Z0-9]{16})\b/g,
    "[REDACTED_KEY]",
  );
  mask(
    /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
    "[REDACTED_JWT]",
  );
  mask(
    /(https?:\/\/|postgres(?:ql)?:\/\/|mysql:\/\/|redis:\/\/)[^\s/@:]+:[^\s/@]+@/gi,
    (match, protocol) => `${protocol}[REDACTED_CREDENTIALS]@`,
  );
  mask(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED_EMAIL]");
  return { text, redactions };
}

type EvidenceReport = {
  evidence: Array<{ id: string; line: number; quote: string }>;
  observations: Array<{ evidenceIds: string[] }>;
  hypotheses: Array<{ evidenceIds: string[] }>;
};

export function assertEvidence(
  report: EvidenceReport,
  maskedLogs: string,
): void {
  const lines = maskedLogs.split("\n");
  const ids = new Set<string>();
  for (const evidence of report.evidence) {
    if (
      ids.has(evidence.id) ||
      !Number.isInteger(evidence.line) ||
      evidence.line < 1 ||
      evidence.line > lines.length ||
      evidence.quote !== lines[evidence.line - 1]
    ) {
      throw new ApiError(
        502,
        "INVALID_EVIDENCE",
        "Ответ модели содержит неподтверждённые цитаты. Попробуйте уточнить логи.",
      );
    }
    ids.add(evidence.id);
  }
  for (const statement of [...report.observations, ...report.hypotheses]) {
    if (statement.evidenceIds.some((id) => !ids.has(id))) {
      throw new ApiError(
        502,
        "INVALID_EVIDENCE",
        "Ответ модели ссылается на отсутствующие доказательства.",
      );
    }
  }
}
