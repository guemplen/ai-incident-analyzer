import test from "node:test";
import assert from "node:assert/strict";
import {
  translations,
  detectBrowserLanguage,
  resolveLanguagePreference,
  apiErrorMessage,
} from "../client/i18n.js";
import { errorMessages } from "../shared/error-messages.js";

function stringLeaves(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") {
    assert.ok(value.trim().length > 0, `Empty translation at ${prefix}`);
    return { [prefix]: value };
  }
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value),
    `Invalid translation at ${prefix}`,
  );
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, child]) =>
      Object.entries(stringLeaves(child, prefix ? `${prefix}.${key}` : key)),
    ),
  );
}

test("all interface and error dictionaries contain the same complete, non-empty keys", () => {
  const russian = stringLeaves(translations.ru);
  const english = stringLeaves(translations.en);
  const ukrainian = stringLeaves(translations.uk);
  assert.deepEqual(Object.keys(english).sort(), Object.keys(russian).sort());
  assert.deepEqual(Object.keys(ukrainian).sort(), Object.keys(russian).sort());
  assert.ok(Object.keys(english).length > 60);
  for (const value of Object.values(english))
    assert.doesNotMatch(value, /[а-яёіїєґ]/i);
  assert.match(translations.uk.heroTitle, /[іїєґ]/i);
  for (const language of ["en", "uk"] as const) {
    assert.deepEqual(
      Object.keys(errorMessages[language]).sort(),
      Object.keys(errorMessages.ru).sort(),
    );
    stringLeaves(errorMessages[language]);
  }
});

test("browser language detection normalizes regions and chooses the first supported locale", () => {
  assert.equal(detectBrowserLanguage(["uk-UA"]), "uk");
  assert.equal(detectBrowserLanguage([" EN_us "]), "en");
  assert.equal(detectBrowserLanguage(["ru-RU"]), "ru");
  assert.equal(detectBrowserLanguage(["de-DE", "uk-UA", "en-US"]), "uk");
  assert.equal(detectBrowserLanguage(["fr-FR", "en-GB", "ru-RU"]), "en");
  assert.equal(detectBrowserLanguage(["en-US", "uk-UA"]), "en");
  assert.equal(detectBrowserLanguage(["ua-UA"]), "en");
  assert.equal(detectBrowserLanguage(["de-DE", "fr-FR"]), "en");
  assert.equal(detectBrowserLanguage([]), "en");
});

test("explicit saved choices override the browser while auto and invalid storage fall back to detection", () => {
  assert.equal(resolveLanguagePreference("en", ["uk-UA"]), "en");
  assert.equal(resolveLanguagePreference("uk", ["en-US"]), "uk");
  assert.equal(resolveLanguagePreference("ru", ["en-US"]), "ru");
  for (const preference of [
    "auto",
    null,
    undefined,
    "ua",
    "en-US",
    "EN",
    "",
    1,
    {},
  ]) {
    assert.equal(resolveLanguagePreference(preference, ["uk-UA"]), "uk");
  }
});

test("frontend errors use safe localized codes and unknown or inherited keys have a safe fallback", () => {
  for (const language of ["ru", "en", "uk"] as const) {
    assert.equal(
      apiErrorMessage(language, "API_KEY_MISSING"),
      errorMessages[language].API_KEY_MISSING,
    );
    assert.equal(
      apiErrorMessage(language, "UNKNOWN_PROVIDER_SECRET"),
      errorMessages[language].INTERNAL_ERROR,
    );
    assert.equal(
      apiErrorMessage(language, "__proto__"),
      errorMessages[language].INTERNAL_ERROR,
    );
    assert.equal(
      apiErrorMessage(language, "constructor"),
      errorMessages[language].INTERNAL_ERROR,
    );
  }
});
