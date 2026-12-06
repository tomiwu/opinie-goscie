/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, beforeEach } from "vitest";
import { LANG_STORAGE_KEY, langFromStorage, pickLang, saveLangOverride } from "./lang";

describe("pickLang", () => {
  it("picks the first supported language", () => {
    expect(pickLang(["de-DE", "en-US"])).toBe("de");
  });

  it("skips unsupported languages", () => {
    expect(pickLang(["fr-FR", "uk-UA"])).toBe("uk");
  });

  it("ignores case", () => {
    expect(pickLang(["PL-pl"])).toBe("pl");
  });

  it("accepts a bare language code", () => {
    expect(pickLang(["en"])).toBe("en");
  });

  it("falls back to English when nothing matches", () => {
    expect(pickLang(["fr-FR", "ja"])).toBe("en");
  });

  it("falls back to English for an empty list", () => {
    expect(pickLang([])).toBe("en");
  });

  it("maps regional tags from the acceptance list", () => {
    expect(pickLang(["uk-UA"])).toBe("uk");
    expect(pickLang(["de-AT"])).toBe("de");
    expect(pickLang(["pl"])).toBe("pl");
    expect(pickLang(["fr-FR"])).toBe("en");
  });
});

describe("langFromStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when no override is stored", () => {
    expect(langFromStorage()).toBeNull();
  });

  it("returns a stored supported language", () => {
    localStorage.setItem(LANG_STORAGE_KEY, "de");
    expect(langFromStorage()).toBe("de");
  });

  it("returns null for an invalid stored value", () => {
    localStorage.setItem(LANG_STORAGE_KEY, "fr");
    expect(langFromStorage()).toBeNull();
  });

  it("saveLangOverride persists the language", () => {
    saveLangOverride("uk");
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe("uk");
    expect(langFromStorage()).toBe("uk");
  });
});
