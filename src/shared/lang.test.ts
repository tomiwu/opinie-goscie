import { describe, expect, it } from "vitest";
import { pickLang } from "./lang";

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
});
