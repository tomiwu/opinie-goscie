import { describe, expect, it } from "vitest";
import { de } from "./de";
import { en, type MessageKey } from "./en";
import { t } from "./index";
import { pl } from "./pl";
import { uk } from "./uk";

const catalogs = { pl, en, de, uk } as const;

function catalogKeys(catalog: Record<string, string>): string[] {
  return Object.keys(catalog).sort();
}

describe("i18n catalogs", () => {
  it("has the same keys in all four languages", () => {
    const enKeys = catalogKeys(en);
    for (const lang of ["pl", "de", "uk"] as const) {
      expect(catalogKeys(catalogs[lang])).toEqual(enKeys);
    }
  });

  it("has no empty values", () => {
    for (const [lang, catalog] of Object.entries(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) {
        expect(value.trim().length, `${lang}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it("resolves every key for each language via MessageKey", () => {
    const keys = Object.keys(en) as MessageKey[];
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      expect(en[key].length).toBeGreaterThan(0);
    }
  });

  it("translates via t() for each language", () => {
    expect(t("pl", "sendButton")).toBe(pl.sendButton);
    expect(t("en", "questionStay")).toBe(en.questionStay);
    expect(t("de", "reviewGoogle")).toBe(de.reviewGoogle);
    expect(t("uk", "gdprNote")).toBe(uk.gdprNote);
  });
});
