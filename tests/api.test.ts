import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../server/app.js";
import { inputLog, reportFor } from "./fixtures.js";

test("health is available without making a provider request", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(calls, 0);
});

test("valid request returns checked report and redaction metadata", async () => {
  const app = createApp({
    analyze: async (logs) => reportFor(logs),
    model: "test-model",
  });
  const response = await request(app)
    .post("/api/analyze")
    .send({ logs: inputLog });
  assert.equal(response.status, 200);
  assert.equal(response.body.report.evidence[0].quote, inputLog);
  assert.deepEqual(response.body.meta, {
    model: "test-model",
    redacted: false,
    lineCount: 1,
    language: "ru",
  });
});

test("provider only receives masked logs and cannot return original secret as evidence", async () => {
  let received = "";
  const app = createApp({
    analyze: async (logs) => {
      received = logs;
      return reportFor(logs);
    },
  });
  const response = await request(app)
    .post("/api/analyze")
    .send({ logs: "ERROR password=synthetic-secret" });
  assert.equal(response.status, 200);
  assert.equal(received.includes("synthetic-secret"), false);
  assert.equal(response.body.meta.redacted, true);
  assert.equal(
    JSON.stringify(response.body).includes("synthetic-secret"),
    false,
  );
});

test("invalid payloads do not consume a provider request", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
    rateLimit: 100,
  });
  for (const payload of [
    {},
    { logs: 42 },
    { logs: "   " },
    { logs: ["error"] },
  ]) {
    const response = await request(app).post("/api/analyze").send(payload);
    assert.equal(response.status, 400);
    assert.ok(response.body.error.code);
  }
  const malformed = await request(app)
    .post("/api/analyze")
    .set("Content-Type", "application/json")
    .send('{"logs":');
  assert.equal(malformed.status, 400);
  assert.equal(calls, 0);
});

test("oversized text and too many lines are rejected before provider", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  for (const logs of ["a".repeat(65537), Array(1001).fill("x").join("\n")]) {
    const response = await request(app).post("/api/analyze").send({ logs });
    assert.equal(response.status, 413);
  }
  assert.equal(calls, 0);
});

test("malformed model structure and fabricated evidence are rejected", async () => {
  const invalidStructure = createApp({
    analyze: async () => ({ summary: "guess" }),
  });
  assert.equal(
    (
      await request(invalidStructure)
        .post("/api/analyze")
        .send({ logs: inputLog })
    ).status,
    502,
  );
  const fabricated = reportFor();
  fabricated.evidence[0]!.quote = "invented root cause";
  const invalidEvidence = createApp({ analyze: async () => fabricated });
  assert.equal(
    (
      await request(invalidEvidence)
        .post("/api/analyze")
        .send({ logs: inputLog })
    ).status,
    502,
  );
});

test("missing configuration is explicit and never calls provider", async () => {
  let calls = 0;
  const app = createApp({
    configured: false,
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  const response = await request(app)
    .post("/api/analyze")
    .send({ logs: inputLog });
  assert.equal(response.status, 503);
  assert.ok(response.body.error.code);
  assert.equal(calls, 0);
});

test("provider quota and authentication errors are safe and distinct from success", async () => {
  for (const [providerStatus, expectedStatus] of [
    [429, 429],
    [403, 502],
    [500, 502],
  ]) {
    const app = createApp({
      analyze: async () => {
        throw Object.assign(new Error("secret-key-should-not-leak"), {
          status: providerStatus,
        });
      },
    });
    const response = await request(app)
      .post("/api/analyze")
      .send({ logs: inputLog });
    assert.equal(response.status, expectedStatus);
    assert.ok(response.body.error.code);
    assert.equal(
      JSON.stringify(response.body).includes("secret-key-should-not-leak"),
      false,
    );
    assert.equal(response.body.report, undefined);
  }
});

test("provider timeout returns an error even if provider ignores abort", async () => {
  const app = createApp({
    analyze: async () => new Promise(() => {}),
    timeoutMs: 15,
  });
  const response = await request(app)
    .post("/api/analyze")
    .send({ logs: inputLog });
  assert.equal(response.status, 504);
});

test("cross-origin requests are denied without a provider call", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  const response = await request(app)
    .post("/api/analyze")
    .set("Origin", "https://untrusted.example.invalid")
    .send({ logs: inputLog });
  assert.equal(response.status, 403);
  assert.equal(calls, 0);
});

test("local rate limit bounds provider calls", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async (logs) => {
      calls++;
      return reportFor(logs);
    },
    rateLimit: 1,
  });
  assert.equal(
    (await request(app).post("/api/analyze").send({ logs: inputLog })).status,
    200,
  );
  assert.equal(
    (await request(app).post("/api/analyze").send({ logs: inputLog })).status,
    429,
  );
  assert.equal(calls, 1);
});

test("untrusted Host is rejected to reduce DNS rebinding exposure", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  const response = await request(app)
    .post("/api/analyze")
    .set("Host", "attacker.example.invalid")
    .send({ logs: inputLog });
  assert.equal(response.status, 403);
  assert.equal(calls, 0);
});

test("unknown input fields and unsupported media types are rejected", async () => {
  let calls = 0;
  const app = createApp({
    analyze: async () => {
      calls++;
      return reportFor();
    },
  });
  assert.equal(
    (
      await request(app)
        .post("/api/analyze")
        .send({ logs: inputLog, apiKey: "synthetic-key" })
    ).status,
    400,
  );
  assert.equal(
    (await request(app).post("/api/analyze").type("text").send(inputLog))
      .status,
    415,
  );
  assert.equal(calls, 0);
});
