import { describe, expect, it } from "vitest";
import {
  choosePublic,
  declineContact,
  initialFlowState,
  selectStars,
  submitAreas,
} from "../shared/flow";
import { inviteHeadingKey, inviteShowsLead, thanksMessageKey } from "./thanksMessage";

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
