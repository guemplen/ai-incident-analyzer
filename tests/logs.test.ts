import test from "node:test";
import assert from "node:assert/strict";
import { assertEvidence, normalizeLogs, redactLogs } from "../server/logs.js";
import { inputLog, reportFor } from "./fixtures.js";

test("normalization removes BOM and preserves logical line numbering across CRLF", () => {
  assert.equal(
    normalizeLogs("\uFEFFfirst\r\nsecond\rthird"),
    "first\nsecond\nthird",
  );
});

test("limits are measured in UTF-8 bytes and lines, not characters alone", () => {
  assert.throws(() => normalizeLogs("я".repeat(32769)));
  assert.throws(() =>
    normalizeLogs(Array.from({ length: 1001 }, () => "x").join("\n")),
  );
  assert.equal(normalizeLogs("a".repeat(65536)).length, 65536);
});

test("empty and binary-like logs are rejected", () => {
  assert.throws(() => normalizeLogs(" \r\n "));
  assert.throws(() => normalizeLogs("error\0binary"));
});

test("known secret forms are masked before external processing", () => {
  const secrets = [
    "demoPassword123",
    "demoBearer123",
    "demoJsonSecret123",
    "demoApiKey123",
    "demoRedisPass123",
    "demo.user@example.invalid",
  ];
  const input = [
    `password=${secrets[0]}`,
    `Authorization: Bearer ${secrets[1]}`,
    `{"password":"${secrets[2]}","api_key":"${secrets[3]}"}`,
    `redis://demo:${secrets[4]}@localhost:6379`,
    `user=${secrets[5]}`,
  ].join("\n");
  const result = redactLogs(input);
  for (const secret of secrets)
    assert.equal(
      result.text.includes(secret),
      false,
      `Unmasked synthetic secret: ${secret}`,
    );
  assert.ok(result.redactions >= 6);
  assert.equal(result.text.split("\n").length, input.split("\n").length);
});

test("multiline private key masking preserves evidence line numbers", () => {
  const input =
    "before\n-----BEGIN PRIVATE KEY-----\nSYNTHETIC_KEY_MATERIAL\n-----END PRIVATE KEY-----\nafter";
  const result = redactLogs(input);
  assert.equal(result.text.includes("SYNTHETIC_KEY_MATERIAL"), false);
  assert.equal(result.text.split("\n").length, 5);
  assert.equal(result.text.split("\n")[4], "after");
});

test("exact evidence is accepted and fabricated or partial quotations rejected", () => {
  assert.doesNotThrow(() => assertEvidence(reportFor(), inputLog));
  const fabricated = reportFor();
  fabricated.evidence[0]!.quote = "database crashed";
  assert.throws(() => assertEvidence(fabricated, inputLog));
  fabricated.evidence[0]!.quote = "No space left on device";
  assert.throws(() => assertEvidence(fabricated, inputLog));
});

test("out-of-range evidence, duplicate IDs and dangling references are rejected", () => {
  const wrongLine = reportFor();
  wrongLine.evidence[0]!.line = 2;
  assert.throws(() => assertEvidence(wrongLine, inputLog));
  const duplicate = reportFor();
  duplicate.evidence.push({ ...duplicate.evidence[0]! });
  assert.throws(() => assertEvidence(duplicate, inputLog));
  const dangling = reportFor();
  dangling.hypotheses[0]!.evidenceIds = ["missing"];
  assert.throws(() => assertEvidence(dangling, inputLog));
});
