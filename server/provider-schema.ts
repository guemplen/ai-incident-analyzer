import { z } from "zod";
import { reportSchema } from "../shared/schema.js";

// Gemini отклоняет схему с большим числом ограничений на вложенные массивы.
// Отправляем только структуру, а все ограничения проверяем через Zod после ответа.
const localOnly = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
]);

function structuralSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(structuralSchema);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !localOnly.has(key))
        .map(([key, child]) => [key, structuralSchema(child)]),
    );
  }
  return value;
}

export const geminiReportJsonSchema = structuralSchema(
  z.toJSONSchema(reportSchema),
);
