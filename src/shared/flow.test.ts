import { describe, expect, it } from "vitest";
import { validateAnswer } from "./answer";
import {
  backFromAreas,
  backFromContact,
  backFromInvite,
  choosePublic,
  declineContact,
  initialFlowState,
  selectStars,
  setRoomOnStars,
  shouldDispatchOnContactComplete,
  shouldDispatchOnEnterInvite,
  showSmallPublicLinks,
  submitAreas,
  submitContact,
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

describe("submitAreas decision table", () => {
  it("overall 5 is not handled on the area step", () => {
    const state = { ...initialFlowState(), step: "areas" as const, stars: 5 as const };
    expect(submitAreas(state, { categoryScores: {} })).toBe(state);
  });

  it("routes to invite when overall is 4 and no area is rated", () => {
    const areas = selectStars(initialFlowState(), 4);
    expect(submitAreas(areas, { categoryScores: {} })).toMatchObject({ step: "invite" });
  });

  it("routes to contact when overall is 3 and no area is rated", () => {
    const areas = selectStars(initialFlowState(), 3);
    expect(submitAreas(areas, { categoryScores: {} })).toMatchObject({ step: "contact" });
  });

  it("routes to invite when every rated area is 4 or 5", () => {
    const areas = selectStars(initialFlowState(), 3);
    const scores = { room: 4 as const, staff: 5 as const };
    expect(submitAreas(areas, { categoryScores: scores })).toMatchObject({
      step: "invite",
      categoryScores: scores,
    });
  });

  it("routes to contact when one rated area is 1-3", () => {
    const areas = selectStars(initialFlowState(), 3);
    expect(submitAreas(areas, { categoryScores: { room: 4, noise: 2 } })).toMatchObject({
      step: "contact",
    });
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
  it("flags invite entry and contact completion", () => {
    expect(shouldDispatchOnEnterInvite("invite", "stars")).toBe(true);
    expect(shouldDispatchOnEnterInvite("invite", "invite")).toBe(false);
    expect(shouldDispatchOnContactComplete("thanks", "contact")).toBe(true);
    expect(shouldDispatchOnContactComplete("thanks", "invite")).toBe(false);
  });
});

describe("showSmallPublicLinks", () => {
  it("is always false on flow v2", () => {
    const thanks = declineContact(
      submitAreas(selectStars(initialFlowState(), 1), { categoryScores: { staff: 2 } }),
    );
    expect(showSmallPublicLinks(thanks, on)).toBe(false);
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
