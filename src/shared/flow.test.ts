import { describe, expect, it } from "vitest";
import { validateAnswer, type CategoryScores } from "./answer";
import {
  backFromAreas,
  backFromContact,
  backFromInvite,
  choosePublic,
  declineContact,
  initialFlowState,
  selectStars,
  setAreaFields,
  setRoomOnStars,
  shouldDispatchOnContactComplete,
  shouldDispatchOnEnterContact,
  shouldDispatchOnEnterInvite,
  submitAreas,
  submitContact,
  toAnswer,
  type FlowContext,
} from "./flow";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO = "2026-01-15T10:00:00.000Z";

const ctx: FlowContext = { place: "reception", lang: "en" };

const deps = {
  id: () => VALID_ID,
  now: () => new Date(VALID_ISO),
};

describe("selectStars", () => {
  it("routes 5 stars to invite and 1-4 to areas", () => {
    const start = initialFlowState();
    expect(selectStars(start, 5)).toMatchObject({ step: "invite", stars: 5 });
    expect(selectStars(start, 4)).toMatchObject({ step: "areas", stars: 4 });
    for (const stars of [1, 2, 3] as const) {
      expect(selectStars(start, stars)).toMatchObject({ step: "areas", stars });
    }
  });

  it("keeps the room number from screen 1", () => {
    const withRoom = setRoomOnStars(initialFlowState(), "12A");
    expect(selectStars(withRoom, 3)).toMatchObject({ step: "areas", room: "12A" });
    expect(selectStars(withRoom, 5)).toMatchObject({ step: "invite", room: "12A" });
  });

  it("keeps a space inside the room and limits the length", () => {
    expect(setRoomOnStars(initialFlowState(), "12 A").room).toBe("12 A");
    expect(setRoomOnStars(initialFlowState(), "12345678901").room).toBe("1234567890");
  });

  it("does not change the room after the guest leaves screen 1", () => {
    const areas = selectStars(initialFlowState(), 3);
    expect(setRoomOnStars(areas, "999")).toBe(areas);
  });

  it("does not change state when the step is not stars", () => {
    const areas = selectStars(initialFlowState(), 2);
    expect(selectStars(areas, 5)).toBe(areas);
  });

  it("clears prior form data but keeps room when a new rating is picked from stars", () => {
    const withRoom = { ...setRoomOnStars(initialFlowState(), "9"), details: "old" };
    const next = selectStars(withRoom, 5);
    expect(next).toMatchObject({
      step: "invite",
      stars: 5,
      room: "9",
      categoryScores: {},
      details: "",
      contact: "",
      publicChoice: null,
    });
  });
});

const AREA_DECISIONS: ReadonlyArray<{
  stars: 1 | 2 | 3 | 4;
  scores: CategoryScores;
  step: "invite" | "contact";
}> = [
  { stars: 4, scores: {}, step: "invite" },
  { stars: 3, scores: {}, step: "contact" },
  { stars: 2, scores: {}, step: "contact" },
  { stars: 1, scores: {}, step: "contact" },
  { stars: 4, scores: { room: 5, spa: 4 }, step: "invite" },
  { stars: 3, scores: { room: 4, staff: 5 }, step: "invite" },
  { stars: 2, scores: { cleanliness: 4 }, step: "invite" },
  { stars: 1, scores: { room: 5, staff: 4 }, step: "invite" },
  { stars: 4, scores: { noise: 3 }, step: "contact" },
  { stars: 4, scores: { spa: 1 }, step: "contact" },
  { stars: 3, scores: { room: 4, noise: 2 }, step: "contact" },
  { stars: 2, scores: { staff: 3 }, step: "contact" },
  { stars: 1, scores: { noise: 1 }, step: "contact" },
  { stars: 4, scores: { room: undefined }, step: "invite" },
  { stars: 2, scores: { room: undefined }, step: "contact" },
];

describe("submitAreas decision table", () => {
  it("overall 5 is not handled on the area step", () => {
    const state = { ...initialFlowState(), step: "areas" as const, stars: 5 as const };
    expect(submitAreas(state, { categoryScores: {} })).toBe(state);
  });

  it("follows the full invite decision table", () => {
    for (const row of AREA_DECISIONS) {
      const areas = selectStars(initialFlowState(), row.stars);
      const next = submitAreas(areas, { categoryScores: row.scores });
      expect(next.step, JSON.stringify(row)).toBe(row.step);
    }
  });

  it("omits skipped areas from categoryScores", () => {
    const areas = selectStars(initialFlowState(), 4);
    const next = submitAreas(areas, { categoryScores: { restaurant: 5 } });
    expect(next.categoryScores).toEqual({ restaurant: 5 });
    expect(next.categoryScores.room).toBeUndefined();
  });
});

describe("contact and invite steps", () => {
  it("moves from contact to thanks with consent", () => {
    const contact = submitAreas(selectStars(initialFlowState(), 2), {
      categoryScores: { noise: 2 },
    });
    const next = submitContact(contact, {
      contact: " test@example.com ",
      contactConsent: true,
    });
    expect(next).toMatchObject({
      step: "thanks",
      contact: "test@example.com",
      contactConsent: true,
    });
  });

  it("declines contact and clears fields", () => {
    const contact = submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { spa: 1 } });
    expect(declineContact(contact)).toMatchObject({
      step: "thanks",
      contact: "",
      contactConsent: false,
    });
  });

  it("records a public choice from invite", () => {
    const invite = selectStars(initialFlowState(), 5);
    expect(choosePublic(invite, "google")).toMatchObject({
      step: "thanks",
      publicChoice: "google",
    });
  });
});

describe("back navigation", () => {
  it("returns to stars from areas and keeps room", () => {
    const areas = selectStars(setRoomOnStars(initialFlowState(), "7"), 3);
    expect(backFromAreas(areas)).toMatchObject({ step: "stars", room: "7", stars: null });
  });

  it("returns from invite to areas when overall is below 5", () => {
    const after = submitAreas(selectStars(initialFlowState(), 3), {
      categoryScores: { room: 5 },
      details: "Quiet",
    });
    expect(backFromInvite(after)).toMatchObject({ step: "areas", details: "Quiet" });
  });

  it("returns from invite to stars when overall is 5", () => {
    const invite = selectStars(setRoomOnStars(initialFlowState(), "3"), 5);
    expect(backFromInvite(invite)).toMatchObject({ step: "stars", room: "3" });
  });

  it("returns from contact to areas", () => {
    const contact = submitAreas(selectStars(initialFlowState(), 2), {
      categoryScores: { noise: 1 },
    });
    expect(backFromContact(contact)).toMatchObject({ step: "areas", contact: "" });
  });
});

describe("dispatch helpers", () => {
  it("flags invite entry, contact entry and contact completion", () => {
    expect(shouldDispatchOnEnterInvite("invite", "stars")).toBe(true);
    expect(shouldDispatchOnEnterInvite("invite", "invite")).toBe(false);
    expect(shouldDispatchOnEnterContact("contact", "areas")).toBe(true);
    expect(shouldDispatchOnEnterContact("contact", "stars")).toBe(false);
    expect(shouldDispatchOnContactComplete("thanks", "contact")).toBe(true);
    expect(shouldDispatchOnContactComplete("thanks", "invite")).toBe(false);
  });

  it("keeps the same answer id across steps after stars are chosen", () => {
    const invite = submitAreas(selectStars(initialFlowState(), 3), { categoryScores: { room: 4 } });
    const thanked = choosePublic(invite, "google");
    const first = toAnswer(invite, ctx);
    const second = toAnswer(thanked, ctx);
    expect(first.id).toBe(second.id);
    expect(first.createdAt).toBe(second.createdAt);
  });
});

describe("setAreaFields", () => {
  it("stores area scores and details on the area step", () => {
    const areas = selectStars(initialFlowState(), 3);
    expect(setAreaFields(areas, { room: 4 }, "Quiet")).toMatchObject({
      step: "areas",
      categoryScores: { room: 4 },
      details: "Quiet",
    });
  });

  it("does not change state on another step", () => {
    const start = initialFlowState();
    expect(setAreaFields(start, { room: 4 }, "Quiet")).toBe(start);
  });
});

describe("toAnswer", () => {
  it("builds a valid answer with categoryScores", () => {
    const state = submitAreas(selectStars(setRoomOnStars(initialFlowState(), "101"), 3), {
      categoryScores: { room: 4, staff: 5 },
      details: "Nice",
    });
    const invited = choosePublic(state, "facebook");
    const answer = toAnswer(invited, ctx, deps);
    expect(answer).toMatchObject({
      stars: 3,
      room: "101",
      categoryScores: { room: 4, staff: 5 },
      details: "Nice",
      categories: [],
      publicChoice: "facebook",
    });
    expect(validateAnswer(answer).ok).toBe(true);
  });

  it("trims the room only when it builds the answer", () => {
    const state = selectStars(setRoomOnStars(initialFlowState(), " 12 A "), 5);
    expect(state.room).toBe(" 12 A ");
    expect(toAnswer(state, ctx, deps).room).toBe("12 A");
  });

  it("builds a 5-star answer without category scores", () => {
    const invite = selectStars(setRoomOnStars(initialFlowState(), "8"), 5);
    const answer = toAnswer(invite, { place: "restaurant", lang: "pl" }, deps);
    expect(answer).toMatchObject({
      stars: 5,
      place: "restaurant",
      lang: "pl",
      categoryScores: {},
      publicChoice: null,
    });
    expect(validateAnswer(answer).ok).toBe(true);
  });

  it("keeps contact only when the guest gives consent", () => {
    const withConsent = submitContact(
      submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { noise: 2 } }),
      { contact: " test@example.com ", contactConsent: true },
    );
    expect(toAnswer(withConsent, ctx, deps)).toMatchObject({
      contact: "test@example.com",
      contactConsent: true,
    });

    const noConsent = submitContact(
      submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { noise: 2 } }),
      { contact: "test@example.com" },
    );
    expect(toAnswer(noConsent, ctx, deps)).toMatchObject({
      contact: "",
      contactConsent: false,
    });
  });
});
