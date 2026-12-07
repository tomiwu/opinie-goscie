import { describe, expect, it } from "vitest";
import { t } from "../shared/i18n";
import {
  choosePublic,
  declineContact,
  initialFlowState,
  selectStars,
  submitAreas,
  type FlowState,
} from "../shared/flow";
import {
  inviteHeadingKey,
  inviteShowsLead,
  screenLead,
  screenTitleKey,
  thanksMessageKey,
} from "./thanksMessage";

describe("thanksMessageKey", () => {
  it("uses thanksNoInvite after contact path", () => {
    const thanks = declineContact(
      submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { noise: 2 } }),
    );
    expect(thanksMessageKey(thanks)).toBe("thanksNoInvite");
  });

  it("uses thanksFive or thanksFour after a public choice", () => {
    const five = choosePublic(selectStars(initialFlowState(), 5), "google");
    expect(thanksMessageKey(five)).toBe("thanksFive");
    const four = choosePublic(
      submitAreas(selectStars(initialFlowState(), 4), { categoryScores: {} }),
      "facebook",
    );
    expect(thanksMessageKey(four)).toBe("thanksFour");
  });

  it("uses thanksFour when overall is 3 but the guest was invited", () => {
    const invited = choosePublic(
      submitAreas(selectStars(initialFlowState(), 3), {
        categoryScores: { room: 5 },
      }),
      "google",
    );
    expect(thanksMessageKey(invited)).toBe("thanksFour");
  });

  it("uses the private thanks text when overall 4 was not invited", () => {
    const thanks = declineContact(
      submitAreas(selectStars(initialFlowState(), 4), { categoryScores: { noise: 2 } }),
    );
    expect(thanksMessageKey(thanks)).toBe("thanksNoInvite");
  });
});

describe("screen copy", () => {
  it("uses one title for each step", () => {
    expect(screenTitleKey(initialFlowState())).toBe("questionStay");
    expect(screenTitleKey(selectStars(initialFlowState(), 4))).toBe("areasTitle");
    expect(screenTitleKey(selectStars(initialFlowState(), 5))).toBe("thanksFive");
    const contact = submitAreas(selectStars(initialFlowState(), 2), {
      categoryScores: { noise: 1 },
    });
    expect(screenTitleKey(contact)).toBe("contactStepTitle");
    expect(screenTitleKey(declineContact(contact))).toBe("thanksNoInvite");
    const invite = submitAreas(selectStars(initialFlowState(), 4), { categoryScores: {} });
    expect(screenTitleKey(invite)).toBe("inviteThanksTitle");
  });

  it("shows the lead only on stars, areas, invite below 5, and contact", () => {
    expect(screenLead(initialFlowState(), "en")).toBe(t("en", "firstLead"));
    expect(screenLead(selectStars(initialFlowState(), 4), "en")).toContain("4");
    expect(screenLead(selectStars(initialFlowState(), 5), "en")).toBe("");
    const invite = submitAreas(selectStars(initialFlowState(), 3), { categoryScores: { room: 5 } });
    expect(screenLead(invite, "en")).toBe(t("en", "inviteThanksLead"));
    const contact = submitAreas(selectStars(initialFlowState(), 2), {
      categoryScores: { noise: 1 },
    });
    expect(screenLead(contact, "en")).toBe(t("en", "contactStepLead"));
    expect(screenLead(declineContact(contact), "en")).toBe("");
    const areasWithoutStars: FlowState = { ...initialFlowState(), step: "areas" };
    expect(screenLead(areasWithoutStars, "en")).toBe("");
  });
});

describe("invite copy helpers", () => {
  it("shows invite lead only below 5 stars", () => {
    expect(inviteShowsLead(selectStars(initialFlowState(), 5))).toBe(false);
    expect(inviteShowsLead(selectStars(initialFlowState(), 4))).toBe(true);
  });

  it("picks invite heading keys", () => {
    expect(inviteHeadingKey(selectStars(initialFlowState(), 5))).toBe("thanksFive");
    expect(
      inviteHeadingKey(submitAreas(selectStars(initialFlowState(), 3), { categoryScores: {} })),
    ).toBe("inviteThanksTitle");
  });
});
