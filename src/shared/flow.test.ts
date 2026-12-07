import { describe, expect, it } from "vitest";
import { validateAnswer, type AnswerCategory } from "./answer";
import {
  backToStars,
  choosePublic,
  initialFlowState,
  selectStars,
  showSmallPublicLinks,
  submitLow,
  submitMid,
  toAnswer,
  type FlowConfig,
  type FlowContext,
} from "./flow";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO = "2026-01-15T10:00:00.000Z";

const ctx: FlowContext = { place: "reception", lang: "en" };

const deps = {
  id: () => VALID_ID,
  now: () => new Date(VALID_ISO),
};

const on: FlowConfig = { showPublicLinksAfterLowScore: true };
const off: FlowConfig = { showPublicLinksAfterLowScore: false };

describe("selectStars", () => {
  it("routes 5 stars to high and 4 to mid", () => {
    const start = initialFlowState();
    expect(selectStars(start, 5)).toMatchObject({ step: "high", stars: 5 });
    expect(selectStars(start, 4)).toMatchObject({ step: "mid", stars: 4 });
  });

  it("routes 1-3 stars to low", () => {
    const start = initialFlowState();
    for (const stars of [1, 2, 3] as const) {
      expect(selectStars(start, stars)).toMatchObject({ step: "low", stars });
    }
  });

  it("does not change state when the step is not stars", () => {
    const mid = selectStars(initialFlowState(), 4);
    const low = selectStars(initialFlowState(), 2);
    const high = selectStars(initialFlowState(), 5);
    const thanks = choosePublic(high, "google");
    expect(selectStars(mid, 1)).toBe(mid);
    expect(selectStars(low, 5)).toBe(low);
    expect(selectStars(high, 3)).toBe(high);
    expect(selectStars(thanks, 4)).toBe(thanks);
  });

  it("clears prior form data when a new rating is picked", () => {
    const dirty = {
      ...initialFlowState(),
      midText: "old mid",
      room: "9",
      details: "old",
      categories: ["noise"] as AnswerCategory[],
      contact: "a@b.c",
      contactConsent: true,
      publicChoice: "google" as const,
    };
    const next = selectStars(dirty, 5);
    expect(next).toMatchObject({
      step: "high",
      stars: 5,
      midText: "",
      room: "",
      categories: [],
      details: "",
      contact: "",
      contactConsent: false,
      publicChoice: null,
    });
  });
});

describe("submitMid", () => {
  it("moves from mid to high and stores optional text", () => {
    const mid = selectStars(initialFlowState(), 4);
    const next = submitMid(mid, { midText: "  warmer pool  ", room: " 12 " });
    expect(next).toMatchObject({
      step: "high",
      stars: 4,
      midText: "warmer pool",
      room: "12",
    });
  });

  it("ignores submit when not on mid", () => {
    const low = selectStars(initialFlowState(), 2);
    expect(submitMid(low, { midText: "x" })).toBe(low);
  });
});

describe("submitLow", () => {
  it("moves from low to thanks with form fields", () => {
    const low = selectStars(initialFlowState(), 2);
    const next = submitLow(low, {
      categories: ["cleanliness", "noise"],
      details: " dusty ",
      room: "101",
      contact: " test@example.com ",
      contactConsent: true,
    });
    expect(next).toMatchObject({
      step: "thanks",
      stars: 2,
      categories: ["cleanliness", "noise"],
      details: "dusty",
      room: "101",
      contact: "test@example.com",
      contactConsent: true,
    });
  });

  it("ignores submit when not on low", () => {
    const mid = selectStars(initialFlowState(), 4);
    expect(submitLow(mid, { categories: ["room"] })).toBe(mid);
  });

  it("copies categories so a later change does not alter the state", () => {
    const categories: AnswerCategory[] = ["noise"];
    const next = submitLow(selectStars(initialFlowState(), 2), { categories });
    categories.push("staff");
    expect(next.categories).toEqual(["noise"]);
  });
});

describe("choosePublic", () => {
  it("records google or facebook and opens thanks", () => {
    const high = selectStars(initialFlowState(), 5);
    const google = choosePublic(high, "google");
    expect(google).toMatchObject({
      step: "thanks",
      stars: 5,
      publicChoice: "google",
    });
    const mid = submitMid(selectStars(initialFlowState(), 4), {});
    expect(choosePublic(mid, "facebook")).toMatchObject({
      step: "thanks",
      stars: 4,
      publicChoice: "facebook",
    });
  });

  it("ignores choice when not on high", () => {
    const low = selectStars(initialFlowState(), 1);
    expect(choosePublic(low, "google")).toBe(low);
  });
});

describe("backToStars", () => {
  it("returns to stars from mid or low forms and drops form data", () => {
    const mid = { ...selectStars(initialFlowState(), 4), midText: "pool", room: "12" };
    expect(backToStars(mid)).toEqual(initialFlowState());
    const low = {
      ...selectStars(initialFlowState(), 2),
      details: "Loud",
      categories: ["noise"] as AnswerCategory[],
      contact: "test@example.com",
      contactConsent: true,
    };
    expect(backToStars(low)).toEqual(initialFlowState());
  });

  it("returns to stars from the public review step", () => {
    const high = selectStars(initialFlowState(), 5);
    expect(backToStars(high)).toEqual(initialFlowState());
  });

  it("does not leave stars or thanks", () => {
    const start = initialFlowState();
    const thanks = choosePublic(selectStars(start, 5), "google");
    expect(backToStars(start)).toBe(start);
    expect(backToStars(thanks)).toBe(thanks);
  });
});

describe("showSmallPublicLinks", () => {
  it("is true on thanks after a low score when the config flag is on", () => {
    for (const stars of [1, 2, 3] as const) {
      const thanks = submitLow(selectStars(initialFlowState(), stars), {
        categories: ["other"],
      });
      expect(showSmallPublicLinks(thanks, on)).toBe(true);
    }
  });

  it("is false on thanks when the score is missing", () => {
    const thanks = { ...initialFlowState(), step: "thanks" as const };
    expect(showSmallPublicLinks(thanks, on)).toBe(false);
  });

  it("is false when config flag is off", () => {
    const thanks = submitLow(selectStars(initialFlowState(), 1), { categories: ["staff"] });
    expect(showSmallPublicLinks(thanks, off)).toBe(false);
  });

  it("is false for high-score thanks and non-thanks steps", () => {
    const five = choosePublic(selectStars(initialFlowState(), 5), "google");
    const four = choosePublic(submitMid(selectStars(initialFlowState(), 4), {}), "google");
    expect(showSmallPublicLinks(five, on)).toBe(false);
    expect(showSmallPublicLinks(four, on)).toBe(false);
    expect(showSmallPublicLinks(selectStars(initialFlowState(), 2), on)).toBe(false);
  });
});

describe("toAnswer", () => {
  it("builds a valid low-score answer from thanks", () => {
    const state = submitLow(selectStars(initialFlowState(), 2), {
      categories: ["noise"],
      details: "Loud",
      room: "101",
    });
    const answer = toAnswer(state, ctx, deps);
    expect(answer).toMatchObject({
      id: VALID_ID,
      createdAt: VALID_ISO,
      place: "reception",
      lang: "en",
      stars: 2,
      categories: [],
      categoryScores: {},
      details: "Loud",
      room: "101",
      publicChoice: null,
    });
    expect(validateAnswer(answer).ok).toBe(true);
  });

  it("maps mid text to details for 4 stars", () => {
    const state = choosePublic(
      submitMid(selectStars(initialFlowState(), 4), { midText: "Breakfast", room: "8" }),
      "facebook",
    );
    const answer = toAnswer(state, ctx, deps);
    expect(answer).toMatchObject({
      stars: 4,
      details: "Breakfast",
      room: "8",
      publicChoice: "facebook",
      categories: [],
      categoryScores: {},
    });
    expect(validateAnswer(answer).ok).toBe(true);
  });

  it("keeps contact only when the guest gives consent", () => {
    const withConsent = submitLow(selectStars(initialFlowState(), 1), {
      categories: ["staff"],
      contact: " test@example.com ",
      contactConsent: true,
    });
    expect(toAnswer(withConsent, ctx, deps)).toMatchObject({
      contact: "test@example.com",
      contactConsent: true,
    });

    const noConsent = submitLow(selectStars(initialFlowState(), 1), {
      categories: ["staff"],
      contact: "test@example.com",
    });
    expect(toAnswer(noConsent, ctx, deps)).toMatchObject({
      contact: "",
      contactConsent: false,
    });
  });

  it("does not build an answer when no stars are selected", () => {
    expect(() => toAnswer(initialFlowState(), ctx, deps)).toThrow("Missing stars");
  });

  it("builds a 5-star answer with public choice", () => {
    const state = choosePublic(selectStars(initialFlowState(), 5), "google");
    const answer = toAnswer(state, { place: "restaurant", lang: "pl" }, deps);
    expect(answer).toMatchObject({
      stars: 5,
      place: "restaurant",
      lang: "pl",
      publicChoice: "google",
      details: "",
      categoryScores: {},
    });
    expect(validateAnswer(answer).ok).toBe(true);
  });
});
