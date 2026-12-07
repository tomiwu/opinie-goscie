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
    categoryScores: {},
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
  it("accepts every language and every category", () => {
    const answer = base({ lang: "uk", stars: 1, categories: [...CATEGORIES] });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
    for (const lang of LANGS) {
      expect(validateAnswer(base({ lang })).ok).toBe(true);
    }
  });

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
      id: `  ${VALID_ID}  `,
      createdAt: `  ${VALID_ISO}  `,
      details: "  hello  ",
      room: " 101 ",
      contact: "  test@example.com  ",
      contactConsent: true,
      place: "  restaurant  ",
      lang: "  pl  ",
      categories: ["  staff  ", " noise "],
      publicChoice: "  facebook  ",
    };
    const result = validateAnswer(raw);
    expect(result).toEqual({
      ok: true,
      answer: base({
        details: "hello",
        room: "101",
        contact: "test@example.com",
        contactConsent: true,
        place: "restaurant",
        lang: "pl",
        categories: ["staff", "noise"],
        publicChoice: "facebook",
      }),
    });
  });

  it("accepts omitted text, categories, and consent as empty", () => {
    const raw: Record<string, unknown> = { ...base() };
    delete raw.details;
    delete raw.room;
    delete raw.contact;
    delete raw.categories;
    delete raw.categoryScores;
    delete raw.contactConsent;
    const result = validateAnswer(raw);
    expect(result).toEqual({
      ok: true,
      answer: base({
        details: "",
        room: "",
        contact: "",
        categories: [],
        categoryScores: {},
        contactConsent: false,
      }),
    });
  });

  it("accepts a legacy answer without categoryScores", () => {
    const raw: Record<string, unknown> = { ...base() };
    delete raw.categoryScores;
    expect(validateAnswer(raw)).toEqual({ ok: true, answer: base({ categoryScores: {} }) });
  });

  it("accepts valid categoryScores for low overall stars", () => {
    const answer = base({ categoryScores: { room: 4, staff: 5 } });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });

  it("accepts categoryScores for overall 1 and 4, including a score of 1", () => {
    const low = base({ stars: 1, categoryScores: { noise: 1 } });
    expect(validateAnswer(low)).toEqual({ ok: true, answer: low });
    const mid = base({ stars: 4, categories: [], categoryScores: { restaurant: 5 } });
    expect(validateAnswer(mid)).toEqual({ ok: true, answer: mid });
  });

  it("rejects unknown area ids in categoryScores", () => {
    const result = validateAnswer({
      ...base(),
      categoryScores: { wifi: 4 },
    });
    expect(result).toEqual({ ok: false, errors: ["invalid_area"] });
  });

  it("rejects area scores outside 1-5", () => {
    expect(validateAnswer({ ...base(), categoryScores: { room: 0 } })).toEqual({
      ok: false,
      errors: ["invalid_area_score"],
    });
    expect(validateAnswer({ ...base(), categoryScores: { room: 6 } })).toEqual({
      ok: false,
      errors: ["invalid_area_score"],
    });
    expect(validateAnswer({ ...base(), categoryScores: { room: "4" } })).toEqual({
      ok: false,
      errors: ["invalid_area_score"],
    });
    expect(validateAnswer({ ...base(), categoryScores: { room: 1.5 } })).toEqual({
      ok: false,
      errors: ["invalid_area_score"],
    });
  });

  it("rejects categoryScores when overall stars is 5", () => {
    expect(
      validateAnswer({
        ...base({ stars: 5, categories: [] }),
        categoryScores: { room: 5 },
      }),
    ).toEqual({
      ok: false,
      errors: ["category_scores_not_allowed"],
    });
  });

  it("rejects categoryScores that is not an object", () => {
    expect(validateAnswer({ ...base(), categoryScores: [] })).toEqual({
      ok: false,
      errors: ["invalid_category_scores"],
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
    expect(validateAnswer(null)).toEqual({ ok: false, errors: ["invalid_input"] });
    expect(validateAnswer([])).toEqual({ ok: false, errors: ["invalid_input"] });
    expect(validateAnswer("reception")).toEqual({ ok: false, errors: ["invalid_input"] });
  });

  it("rejects invalid id", () => {
    const result = validateAnswer(base({ id: "not-a-uuid" }));
    expect(result).toEqual({ ok: false, errors: ["invalid_id"] });
  });

  it("rejects invalid createdAt", () => {
    expect(validateAnswer(base({ createdAt: "2026-13-40" }))).toEqual({
      ok: false,
      errors: ["invalid_created_at"],
    });
    expect(validateAnswer(base({ createdAt: "" }))).toEqual({
      ok: false,
      errors: ["invalid_created_at"],
    });
    expect(validateAnswer(base({ createdAt: "2026-02-31T10:00:00.000Z" }))).toEqual({
      ok: false,
      errors: ["invalid_created_at"],
    });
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
    expect(validateAnswer({ ...base(), stars: "3" })).toEqual({
      ok: false,
      errors: ["invalid_stars"],
    });
  });

  it("rejects a category item that is not text", () => {
    expect(validateAnswer({ ...base(), categories: ["room", 1] })).toEqual({
      ok: false,
      errors: ["invalid_category"],
    });
  });

  it("rejects unknown categories", () => {
    const result = validateAnswer(
      base({ categories: ["room", "wifi" as Answer["categories"][number]] }),
    );
    expect(result).toEqual({ ok: false, errors: ["invalid_category"] });
  });

  it("rejects duplicate categories", () => {
    expect(validateAnswer({ ...base(), categories: ["room", " room"] })).toEqual({
      ok: false,
      errors: ["duplicate_category"],
    });
  });

  it("rejects a category list that is not an array", () => {
    expect(validateAnswer({ ...base(), categories: "room" })).toEqual({
      ok: false,
      errors: ["invalid_categories"],
    });
    expect(validateAnswer({ ...base(), stars: 5, categories: null })).toEqual({
      ok: false,
      errors: ["invalid_categories"],
    });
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
    expect(validateAnswer(base({ contact: "test@example.com" }))).toEqual({
      ok: false,
      errors: ["contact_without_consent"],
    });
    const raw: Record<string, unknown> = { ...base(), contact: "test@example.com" };
    delete raw.contactConsent;
    expect(validateAnswer(raw)).toEqual({
      ok: false,
      errors: ["contact_without_consent"],
    });
  });

  it("accepts text at the limit and blank contact after trim", () => {
    const answer = base({
      details: "x".repeat(MAX_DETAILS),
      room: "x".repeat(MAX_ROOM),
      contact: "   ",
      contactConsent: false,
    });
    expect(validateAnswer(answer)).toEqual({
      ok: true,
      answer: { ...answer, contact: "" },
    });
  });

  it("rejects text fields that are not strings", () => {
    expect(validateAnswer({ ...base(), details: 12 })).toEqual({
      ok: false,
      errors: ["invalid_details"],
    });
    expect(validateAnswer({ ...base(), room: 101 })).toEqual({
      ok: false,
      errors: ["invalid_room"],
    });
    expect(validateAnswer({ ...base(), contact: 1, contactConsent: true })).toEqual({
      ok: false,
      errors: ["invalid_contact"],
    });
  });

  it("rejects a consent flag that is not a boolean", () => {
    expect(validateAnswer({ ...base(), contactConsent: "true" })).toEqual({
      ok: false,
      errors: ["invalid_contact_consent"],
    });
    expect(
      validateAnswer({ ...base(), contactConsent: "true", contact: "test@example.com" }),
    ).toEqual({
      ok: false,
      errors: ["invalid_contact_consent"],
    });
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
    expect(result).toEqual({
      ok: false,
      errors: [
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
      ],
    });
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

  it("trims text, writes empty legacy categories, and stores categoryScores", () => {
    const scores: NonNullable<Answer["categoryScores"]> = { cleanliness: 3 };
    const answer = newAnswer(
      {
        place: "  reception  ",
        lang: "en",
        stars: 2,
        categoryScores: scores,
        details: "  loud  ",
        room: " 101 ",
        contact: "  test@example.com  ",
        contactConsent: true,
      },
      { id: () => VALID_ID, now: () => new Date(VALID_ISO) },
    );
    scores.cleanliness = 2;
    expect(answer.place).toBe("reception");
    expect(answer.details).toBe("loud");
    expect(answer.room).toBe("101");
    expect(answer.contact).toBe("test@example.com");
    expect(answer.categories).toEqual([]);
    expect(answer.categoryScores).toEqual({ cleanliness: 3 });
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });

    const high = newAnswer(
      {
        place: "restaurant",
        lang: "uk",
        stars: 5,
        categoryScores: { room: 4 },
      },
      { id: () => VALID_ID, now: () => new Date(VALID_ISO) },
    );
    expect(high.categories).toEqual([]);
    expect(high.categoryScores).toEqual({});
    expect(validateAnswer(high)).toEqual({ ok: true, answer: high });
  });

  it("uses the current time and an empty consent flag when deps are omitted", () => {
    const uuidSpy = vi.spyOn(crypto, "randomUUID").mockReturnValue(VALID_ID);
    const before = Date.now();
    const answer = newAnswer({ place: "reception", lang: "uk", stars: 1 });
    const after = Date.now();
    uuidSpy.mockRestore();
    expect(answer.id).toBe(VALID_ID);
    expect(Date.parse(answer.createdAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(answer.createdAt)).toBeLessThanOrEqual(after);
    expect(answer.contactConsent).toBe(false);
    expect(answer.categories).toEqual([]);
    expect(answer.publicChoice).toBe(null);
    expect(validateAnswer(answer)).toEqual({ ok: true, answer });
  });
});
