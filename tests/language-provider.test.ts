import test from "node:test";
import assert from "node:assert/strict";
import { createGeminiAnalyzer } from "../server/provider.js";
import { geminiReportJsonSchema } from "../server/provider-schema.js";
import { inputLog, reportFor } from "./fixtures.js";

test("actual SDK requests select the explanation language and retain original logs without network access", async (context) => {
  const requests: Array<Record<string, any>> = [];
  context.mock.method(
    globalThis,
    "fetch",
    async (input: string | URL | Request, init?: RequestInit) => {
      const body = await new Request(input, init).json();
      requests.push(body);
      return Response.json({
        candidates: [
          {
            content: {
              role: "model",
              parts: [{ text: JSON.stringify(reportFor()) }],
            },
            finishReason: "STOP",
          },
        ],
      });
    },
  );
  const analyze = createGeminiAnalyzer(
    "SYNTHETIC-TEST-KEY-NOT-A-CREDENTIAL",
    "test-model",
  );
  for (const language of ["ru", "en", "uk"] as const) {
    assert.deepEqual(
      await analyze(inputLog, new AbortController().signal, language),
      reportFor(),
    );
  }
  await analyze(inputLog, new AbortController().signal);
  assert.equal(requests.length, 4);
  const prompts = requests.map((body) =>
    body.systemInstruction.parts
      .map((part: { text: string }) => part.text)
      .join("\n"),
  );
  assert.match(prompts[0], /Russian \(language code ru\)/);
  assert.match(prompts[1], /English \(language code en\)/);
  assert.match(prompts[2], /Ukrainian \(language code uk\)/);
  assert.equal(prompts[3], prompts[0]);
  for (const [index, body] of requests.entries()) {
    assert.equal(body.generationConfig.responseMimeType, "application/json");
    assert.match(prompts[index], /Do not translate.*exact log quotations/);
    assert.ok(body.contents[0].parts[0].text.includes(inputLog));
  }
  for (const prompt of prompts.slice(1, 3))
    assert.doesNotMatch(
      prompt,
      /(?:пиши на русском|Ответ на русском|Текст на русском)/i,
    );
});

test("shared provider schema does not override the language selected by the request", () => {
  assert.doesNotMatch(
    JSON.stringify(geminiReportJsonSchema),
    /на русском языке/i,
  );
});
