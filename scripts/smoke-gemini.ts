import "dotenv/config";
import { readFile } from "node:fs/promises";
import { reportSchema } from "../shared/schema.js";
import { normalizeLogs, redactLogs, assertEvidence } from "../server/logs.js";
import { createGeminiAnalyzer } from "../server/provider.js";
import { providerError } from "../server/errors.js";

// Этот тест расходует квоту Gemini, поэтому запускается отдельно от обычных тестов.
const key = process.env.GEMINI_API_KEY?.trim();
if (!key) {
  console.error(
    "Ключ не задан: добавьте GEMINI_API_KEY в локальный .env. Внешний запрос не выполнен.",
  );
  process.exitCode = 1;
} else {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const logs = redactLogs(
    normalizeLogs(await readFile("samples/disk-full.txt", "utf8")),
  );
  try {
    const raw = await createGeminiAnalyzer(key, model)(
      logs.text,
      AbortSignal.timeout(35_000),
    );
    const parsed = reportSchema.safeParse(raw);
    if (!parsed.success) throw new Error("Отчёт не соответствует схеме.");
    assertEvidence(parsed.data, logs.text);
    console.log(
      JSON.stringify({
        status: "passed",
        provider: "real-gemini",
        model,
        sample: "disk-full",
        evidenceCount: parsed.data.evidence.length,
        severity: parsed.data.severity.level,
      }),
    );
    console.log(
      "Формат и цитаты проверены. Смысл диагноза требует отдельной проверки человеком.",
    );
  } catch (error) {
    const safe = providerError(error);
    console.error(`${safe.code}: ${safe.message}`);
    process.exitCode = 1;
  }
}
