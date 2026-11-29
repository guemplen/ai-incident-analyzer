import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, providerError } from "../server/errors.js";

test("provider status mapping does not expose original exception messages", () => {
  for (const [status, expected] of [
    [429, 429],
    [401, 502],
    [403, 502],
    [404, 502],
    [500, 502],
  ]) {
    const mapped = providerError(
      Object.assign(new Error("SYNTHETIC_PRIVATE_TOKEN"), { status }),
    );
    assert.equal(mapped.status, expected);
    assert.equal(mapped.message.includes("SYNTHETIC_PRIVATE_TOKEN"), false);
  }
});

test("null exceptions and SDK abort errors map to safe responses", () => {
  assert.equal(providerError(null).status, 502);
  assert.equal(providerError({ name: "AbortError" }).status, 504);
  assert.equal(providerError({ name: "TimeoutError" }).status, 504);
});

test("known application errors preserve their code and status", () => {
  const error = new ApiError(
    502,
    "INVALID_EVIDENCE",
    "Неподтверждённая цитата",
  );
  assert.equal(providerError(error), error);
});
