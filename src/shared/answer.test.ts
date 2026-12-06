import { describe, expect, it, vi } from "vitest";
import {
  CATEGORIES,
  LANGS,
  MAX_CONTACT,
  MAX_DETAILS,
  MAX_ROOM,
  newAnswer,
  validateAnswer,
  type Answer,
} from "./answer";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO = "2026-01-15T10:00:00.000Z";

function base(overrides: Partial<Answer> = {}): Answer {
  return {
    id: VALID_ID,
    createdAt: VALID_ISO,
    place: "reception",
    lang: "en",
    stars: 3,
    categories: ["room"],
    details: "",
    room: "101",
    contact: "",
    contactConsent: false,
    publicChoice: null,
    ...overrides,
  };
}

describe("constants", () => {
  it("exports category and language lists", () => {
    expect(CATEGORIES).toEqual(["room", "cleanliness", "restaurant", "staff", "noise", "other"]);
    expect(LANGS).toEqual(["pl", "en", "de", "uk"]);
    expect(MAX_DETAILS).toBe(2000);
    expect(MAX_ROOM).toBe(10);
    expect(MAX_CONTACT).toBe(200);
  });
});

describe("validateAnswer", () => {
  it("accepts a valid low-score answer", () => {
    const result = validateAnswer(base());
    expect(result).toEqual({ ok: true, answer: base() });
  });

  it("accepts a valid high-score answer with empty categories", () => {
    const answer = base({
      stars: 5,
      categories: [],
      publicChoice: "google",
    });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("trims string fields", () => {
    const raw = {
      ...base(),
      details: "  hello  ",
      room: " 101 ",
      contact: "",
      place: "restaurant",
    };
    const result = validateAnswer(raw);
    expect(result).toEqual({
      ok: true,
      answer: base({ details: "hello", room: "101", place: "restaurant" }),
    });
  });

  it("accepts contact when consent is true", () => {
    const answer = base({
      contactConsent: true,
      contact: "test@example.com",
    });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("rejects non-object input", () => {
    expect(validateAnswer(null)).toEqual({
      ok: false,
      errors: ["invalid_input"],
    });
  });

  it("rejects invalid id", () => {
    const result = validateAnswer(base({ id: "not-a-uuid" }));
    expect(result).toEqual({ ok: false, errors: ["invalid_id"] });
  });

  it("rejects invalid createdAt", () => {
    const result = validateAnswer(base({ createdAt: "2026-13-40" }));
    expect(result).toEqual({ ok: false, errors: ["invalid_created_at"] });
  });

  it("rejects invalid place", () => {
    expect(validateAnswer(base({ place: "Reception" }))).toEqual({
      ok: false,
      errors: ["invalid_place"],
    });
    expect(validateAnswer(base({ place: "" }))).toEqual({
      ok: false,
      errors: ["invalid_place"],
    });
  });

  it("rejects invalid lang", () => {
    const result = validateAnswer(base({ lang: "fr" as Answer["lang"] }));
    expect(result).toEqual({ ok: false, errors: ["invalid_lang"] });
  });

  it("rejects invalid stars", () => {
    expect(validateAnswer(base({ stars: 0 as Answer["stars"] }))).toEqual({
      ok: false,
      errors: ["invalid_stars"],
    });
    expect(validateAnswer(base({ stars: 6 as Answer["stars"] }))).toEqual({
      ok: false,
      errors: ["invalid_stars"],
    });
    expect(validateAnswer(base({ stars: 3.5 as Answer["stars"] }))).toEqual({
      ok: false,
      errors: ["invalid_stars"],
    });
  });

  it("rejects unknown categories", () => {
    const result = validateAnswer(
      base({ categories: ["room", "wifi" as Answer["categories"][number]] }),
    );
    expect(result).toEqual({ ok: false, errors: ["invalid_category"] });
  });

  it("rejects duplicate categories", () => {
    const result = validateAnswer(base({ categories: ["room", "room"] }));
    expect(result).toEqual({ ok: false, errors: ["duplicate_category"] });
  });

  it("rejects categories for four or five stars", () => {
    expect(validateAnswer(base({ stars: 4, categories: ["room"] }))).toEqual({
      ok: false,
      errors: ["categories_not_allowed"],
    });
    expect(validateAnswer(base({ stars: 5, categories: ["staff"] }))).toEqual({
      ok: false,
      errors: ["categories_not_allowed"],
    });
  });

  it("rejects details over the limit", () => {
    const result = validateAnswer(base({ details: "x".repeat(MAX_DETAILS + 1) }));
    expect(result).toEqual({ ok: false, errors: ["details_too_long"] });
  });

  it("rejects room over the limit", () => {
    const result = validateAnswer(base({ room: "x".repeat(MAX_ROOM + 1) }));
    expect(result).toEqual({ ok: false, errors: ["room_too_long"] });
  });

  it("rejects contact over the limit", () => {
    const result = validateAnswer(
      base({
        contactConsent: true,
        contact: "x".repeat(MAX_CONTACT + 1),
      }),
    );
    expect(result).toEqual({ ok: false, errors: ["contact_too_long"] });
  });

  it("rejects contact without consent", () => {
    const result = validateAnswer(base({ contact: "test@example.com" }));
    expect(result).toEqual({ ok: false, errors: ["contact_without_consent"] });
  });

  it("rejects invalid publicChoice", () => {
    const result = validateAnswer(base({ publicChoice: "twitter" as Answer["publicChoice"] }));
    expect(result).toEqual({ ok: false, errors: ["invalid_public_choice"] });
  });

  it("accepts facebook publicChoice", () => {
    const answer = base({ stars: 4, categories: [], publicChoice: "facebook" });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("collects multiple errors", () => {
    const result = validateAnswer({
      id: "bad",
      createdAt: "nope",
      place: "!!!",
      lang: "xx",
      stars: 9,
      categories: ["room", "room"],
      details: "x".repeat(MAX_DETAILS + 1),
      room: "x".repeat(MAX_ROOM + 1),
      contact: "test@example.com",
      contactConsent: false,
      publicChoice: "nope",
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected errors");
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "invalid_id",
        "invalid_created_at",
        "invalid_place",
        "invalid_lang",
        "invalid_stars",
        "duplicate_category",
        "details_too_long",
        "room_too_long",
        "contact_without_consent",
        "invalid_public_choice",
      ]),
    );
  });
});

describe("newAnswer", () => {
  it("builds a valid answer with injected id and clock", () => {
    const fixed = new Date("2026-02-01T12:00:00.000Z");
    const answer = newAnswer(
      {
        place: "restaurant",
        lang: "pl",
        stars: 2,
        categories: ["cleanliness", "noise"],
        details: "Too loud",
        room: "205",
        contact: "+48 600 000 000",
        contactConsent: true,
        publicChoice: null,
      },
      {
        id: () => VALID_ID,
        now: () => fixed,
      },
    );
    expect(answer.id).toBe(VALID_ID);
    expect(answer.createdAt).toBe("2026-02-01T12:00:00.000Z");
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("defaults optional fields and clears contact without consent", () => {
    const answer = newAnswer(
      {
        place: "unknown",
        lang: "en",
        stars: 5,
        contact: "should-drop",
        contactConsent: false,
        publicChoice: "google",
      },
      { id: () => VALID_ID, now: () => new Date(VALID_ISO) },
    );
    expect(answer.categories).toEqual([]);
    expect(answer.details).toBe("");
    expect(answer.room).toBe("");
    expect(answer.contact).toBe("");
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("uses crypto.randomUUID when id is not injected", () => {
    const uuidSpy = vi.spyOn(crypto, "randomUUID").mockReturnValue(VALID_ID);
    const answer = newAnswer(
      { place: "reception", lang: "de", stars: 4, publicChoice: null },
      { now: () => new Date(VALID_ISO) },
    );
    expect(uuidSpy).toHaveBeenCalled();
    expect(answer.id).toBe(VALID_ID);
    uuidSpy.mockRestore();
  });
});
