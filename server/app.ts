import express, { type ErrorRequestHandler } from "express";
import path from "node:path";
import fs from "node:fs";
import {
  analysisRequestSchema,
  languageSchema,
  reportSchema,
  type AnalysisResponse,
} from "../shared/schema.js";
import { ApiError, providerError } from "./errors.js";
import { assertEvidence, normalizeLogs, redactLogs } from "./logs.js";
import { createGeminiAnalyzer, type Analyze } from "./provider.js";
import { localizedErrorMessage } from "../shared/error-messages.js";

export interface AppOptions {
  analyze?: Analyze;
  configured?: boolean;
  model?: string;
  timeoutMs?: number;
  rateLimit?: number;
}

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function createApp(options: AppOptions = {}) {
  const app = express();
  const model =
    options.model ??
    (process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite");
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configured =
    options.configured ?? (Boolean(options.analyze) || Boolean(apiKey));
  const analyze =
    options.analyze ??
    (apiKey ? createGeminiAnalyzer(apiKey, model) : undefined);
  const hits = new Map<string, { count: number; resetAt: number }>();
  const active = new Set<string>();
  app.disable("x-powered-by");
  app.set("trust proxy", false);
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    );
    res.setHeader("Cache-Control", "no-store");
    if (!localHosts.has(req.hostname))
      return next(
        new ApiError(
          403,
          "HOST_FORBIDDEN",
          "Сервер доступен только через localhost.",
        ),
      );
    const origin = req.get("origin");
    if (origin) {
      try {
        const url = new URL(origin);
        if (
          !localHosts.has(url.hostname) ||
          !["http:", "https:"].includes(url.protocol)
        )
          throw new Error();
      } catch {
        return next(
          new ApiError(
            403,
            "ORIGIN_FORBIDDEN",
            "Недопустимый источник запроса.",
          ),
        );
      }
    }
    next();
  });
  // Экранирование в JSON увеличивает размер тела запроса по сравнению с текстом логов.
  app.use(express.json({ limit: "512kb", strict: true }));
  app.get("/api/health", (_req, res) =>
    res.json({ status: "ok", configured, model }),
  );
  app.post("/api/analyze", async (req, res, next) => {
    try {
      if (!req.is("application/json"))
        throw new ApiError(
          415,
          "UNSUPPORTED_MEDIA_TYPE",
          "Используйте application/json.",
        );
      const input = analysisRequestSchema.safeParse(req.body);
      if (!input.success)
        throw new ApiError(
          400,
          "INVALID_INPUT",
          "Ожидается JSON со строковым полем logs и необязательным language: ru, en или uk.",
        );
      const logs = normalizeLogs(input.data.logs);
      if (!configured || !analyze)
        throw new ApiError(
          503,
          "API_KEY_MISSING",
          "Gemini не настроен. Добавьте GEMINI_API_KEY в серверный .env и перезапустите сервер.",
        );
      const ip = req.ip ?? "local";
      const now = Date.now();
      for (const [key, value] of hits)
        if (value.resetAt <= now) hits.delete(key);
      const hit = hits.get(ip) ?? { count: 0, resetAt: now + 60_000 };
      if (hit.count >= (options.rateLimit ?? 10))
        throw new ApiError(
          429,
          "RATE_LIMIT",
          "Не более 10 запросов в минуту. Подождите перед повтором.",
        );
      if (active.has(ip))
        throw new ApiError(
          429,
          "ANALYSIS_IN_PROGRESS",
          "Предыдущий анализ ещё выполняется.",
        );
      hit.count += 1;
      hits.set(ip, hit);
      active.add(ip);
      const masked = redactLogs(logs);
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onClose = () => {
        if (!res.writableEnded) controller.abort();
      };
      res.on("close", onClose);
      try {
        const timeout = new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(
              new ApiError(
                504,
                "PROVIDER_TIMEOUT",
                "Gemini не ответил вовремя. Повторите запрос позже.",
              ),
            );
          }, options.timeoutMs ?? 35_000);
        });
        const raw = await Promise.race([
          analyze(masked.text, controller.signal, input.data.language),
          timeout,
        ]);
        const parsed = reportSchema.safeParse(raw);
        if (!parsed.success)
          throw new ApiError(
            502,
            "INVALID_PROVIDER_RESPONSE",
            "Ответ Gemini не соответствует схеме отчёта.",
          );
        assertEvidence(parsed.data, masked.text);
        const result: AnalysisResponse = {
          report: parsed.data,
          meta: {
            model,
            redacted: masked.redactions > 0,
            lineCount: masked.text.split("\n").length,
            language: input.data.language,
          },
        };
        res.json(result);
      } catch (error) {
        throw providerError(error);
      } finally {
        if (timer) clearTimeout(timer);
        active.delete(ip);
        res.off("close", onClose);
      }
    } catch (error) {
      next(error);
    }
  });
  app.use("/api", (_req, _res, next) =>
    next(new ApiError(404, "NOT_FOUND", "API-маршрут не найден.")),
  );
  const clientDirectory = path.resolve("dist/client");
  if (fs.existsSync(path.join(clientDirectory, "index.html"))) {
    app.use(express.static(clientDirectory));
    app.get("/", (_req, res) =>
      res.sendFile(path.join(clientDirectory, "index.html")),
    );
  }
  const errors: ErrorRequestHandler = (error, req, res, _next) => {
    const known =
      error instanceof ApiError
        ? error
        : error?.type === "entity.too.large"
          ? new ApiError(413, "BODY_TOO_LARGE", "Тело запроса слишком велико.")
          : error?.type === "entity.parse.failed"
            ? new ApiError(400, "INVALID_JSON", "Некорректный JSON.")
            : new ApiError(500, "INTERNAL_ERROR", "Внутренняя ошибка сервера.");
    const requestedLanguage = languageSchema.safeParse(req.body?.language);
    const language = requestedLanguage.success ? requestedLanguage.data : "ru";
    res
      .status(known.status)
      .json({
        error: {
          code: known.code,
          message: localizedErrorMessage(known.code, language),
        },
      });
  };
  app.use(errors);
  return app;
}
