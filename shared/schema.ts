import { z } from "zod";

export const MAX_LOG_BYTES = 64 * 1024;
export const MAX_LOG_LINES = 1000;
export const languageSchema = z.enum(["ru", "en", "uk"]);
export type Language = z.infer<typeof languageSchema>;
export const analysisRequestSchema = z
  .object({
    logs: z.string(),
    language: languageSchema.default("ru"),
  })
  .strict();
const text = z
  .string()
  .trim()
  .min(1)
  .max(4000)
  .describe(
    "Natural-language text in the language selected for this request. Preserve technical commands, names and identifiers verbatim.",
  );
const refs = z.array(z.string().min(1).max(40)).max(30);
export const reportSchema = z.object({
  summary: text,
  severity: z.object({
    level: z.enum(["low", "medium", "high", "critical", "unknown"]),
    rationale: text,
  }),
  observations: z
    .array(z.object({ description: text, evidenceIds: refs.min(1) }))
    .max(30),
  evidence: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        line: z.number().int().min(1).max(MAX_LOG_LINES),
        quote: z.string().min(1).max(MAX_LOG_BYTES),
      }),
    )
    .max(30),
  hypotheses: z
    .array(z.object({ cause: text, evidenceIds: refs, verification: text }))
    .max(20),
  missingInformation: z.array(text).max(20),
  diagnostics: z.array(text).max(20),
  remediation: z
    .array(z.object({ action: text, condition: text, risks: text }))
    .max(20),
});
export type IncidentReport = z.infer<typeof reportSchema>;
export interface AnalysisResponse {
  report: IncidentReport;
  meta: {
    model: string;
    redacted: boolean;
    lineCount: number;
    language: Language;
  };
}
export interface ApiErrorResponse {
  error: { code: string; message: string };
}
