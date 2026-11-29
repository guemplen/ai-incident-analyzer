import test from "node:test";
import assert from "node:assert/strict";
import { reportSchema } from "../shared/schema.js";
import { reportFor } from "./fixtures.js";

test("unknown severity is valid when impact is not established", () => {
  assert.equal(reportSchema.parse(reportFor()).severity.level, "unknown");
});

test("report must contain structured hypotheses and evidence references", () => {
  const invalid = { ...reportFor(), hypotheses: ["database crashed"] };
  assert.equal(reportSchema.safeParse(invalid).success, false);
});

test("observations without evidence are rejected", () => {
  const invalid = {
    ...reportFor(),
    observations: [{ description: "Сервис остановлен", evidenceIds: [] }],
  };
  assert.equal(reportSchema.safeParse(invalid).success, false);
});

test("severity outside the agreed enum is rejected", () => {
  const invalid = {
    ...reportFor(),
    severity: { level: "definitely-fatal", rationale: "guess" },
  };
  assert.equal(reportSchema.safeParse(invalid).success, false);
});
