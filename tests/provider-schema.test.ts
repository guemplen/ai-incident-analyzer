import test from "node:test";
import assert from "node:assert/strict";
import { geminiReportJsonSchema } from "../server/provider-schema.js";
import { reportSchema } from "../shared/schema.js";
import { reportFor } from "./fixtures.js";

test("provider schema preserves required report structure without counting constraints", () => {
  const schema = geminiReportJsonSchema as {
    required: string[];
    properties: Record<string, any>;
  };
  assert.ok(schema.required.includes("evidence"));
  assert.deepEqual(schema.properties.severity.properties.level.enum, [
    "low",
    "medium",
    "high",
    "critical",
    "unknown",
  ]);
  assert.equal(
    schema.properties.evidence.items.properties.line.type,
    "integer",
  );
  assert.equal(
    /"(?:minItems|maxItems|minimum|maximum|minLength|maxLength)":/.test(
      JSON.stringify(schema),
    ),
    false,
  );
});

test("local validation still rejects oversized reports and evidence without references", () => {
  const tooLong = reportFor();
  tooLong.summary = "x".repeat(4001);
  assert.equal(reportSchema.safeParse(tooLong).success, false);
  const noRefs = reportFor();
  noRefs.observations[0].evidenceIds = [];
  assert.equal(reportSchema.safeParse(noRefs).success, false);
});
