import { describe, expect, it } from "vitest";
import { de } from "./de";
import { en, type MessageKey } from "./en";
import { t } from "./index";
import { pl } from "./pl";
import { uk } from "./uk";

const catalogs = { pl, en, de, uk } as const;

const FLOW_V2_EN: Partial<Record<MessageKey, string>> = {
  firstLead: "Your feedback helps us improve. This takes less than one minute.",
  areasTitle: "Please rate these areas",
  areasLead:
    "You gave {n} stars overall. Rate the areas you used. You can skip an area that you did not use.",
  areaSkipHint: "Leave empty if not used",
  continueButton: "Continue",
  backToOverallScore: "Back to overall score",
  backToAreas: "Back to area ratings",
  categorySpa: "Spa",
  categoryFoodDrink: "Food and drink",
  categoryService: "Service",
  categoryAtmosphere: "Atmosphere",
  inviteThanksTitle: "Thank you",
  inviteThanksLead:
    "We are glad you told us about your stay. If you want, you can also post a public review.",
  contactStepTitle: "Can we contact you?",
  contactStepLead:
    "Leave your phone or email if you want us to follow up. You can also continue without contact details.",
  contactDecline: "No, thanks",
  thanksNoInvite: "Thank you. We read every answer and we will work on it.",
};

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

  it("translates via t() for each language", () => {
    expect(t("pl", "sendButton")).toBe(pl.sendButton);
    expect(t("en", "questionStay")).toBe(en.questionStay);
    expect(t("de", "reviewGoogle")).toBe(de.reviewGoogle);
    expect(t("uk", "gdprNote")).toBe(uk.gdprNote);
    expect(t("en", "firstLead")).toBe(en.firstLead);
  });

  it("has flow v2 copy in English", () => {
    for (const [key, value] of Object.entries(FLOW_V2_EN)) {
      expect(en[key as MessageKey], key).toBe(value);
    }
  });

  it("states the area score for 1 to 4 stars", () => {
    expect(pl.areasLead).toContain("{n} na 5");
    expect(de.areasLead).toContain("{n} von 5");
    expect(uk.areasLead).toContain("{n} із 5");
    expect(pl.areasLead).not.toContain("(-");
    expect(pl.areaSkipHint).not.toContain("(-");
    expect(pl.inviteThanksLead).not.toContain("(-");
  });
});
