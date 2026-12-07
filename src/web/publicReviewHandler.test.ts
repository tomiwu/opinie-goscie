import { afterEach, describe, expect, it, vi } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { initialFlowState, selectStars, submitAreas, type FlowState } from "../shared/flow";
import { completePublicChoice } from "./publicReviewHandler";

function stubOpen(open: () => void): void {
  vi.stubGlobal("window", { open });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("completePublicChoice", () => {
  it("opens the review window and moves to thanks without sending", () => {
    const order: string[] = [];
    stubOpen(() => {
      order.push("open");
    });
    let committed: FlowState | null = null;
    completePublicChoice(selectStars(initialFlowState(), 5), "google", (next) => {
      committed = next;
      order.push("commit");
    });
    expect(order).toEqual(["commit", "open"]);
    expect(committed).toMatchObject({ step: "thanks", publicChoice: "google" });
  });

  it("opens the configured Google review URL", () => {
    const open = vi.fn();
    stubOpen(open);
    completePublicChoice(selectStars(initialFlowState(), 5), "google", () => {});
    expect(open).toHaveBeenCalledWith(googleReviewUrl, "_blank", "noopener");
  });

  it("opens Facebook after an invited area path", () => {
    const open = vi.fn();
    stubOpen(open);
    const state = submitAreas(selectStars(initialFlowState(), 4), { categoryScores: {} });
    let committed: FlowState | null = null;
    completePublicChoice(state, "facebook", (next) => {
      committed = next;
    });
    expect(open).toHaveBeenCalledWith(facebookReviewUrl, "_blank", "noopener");
    expect(committed).toMatchObject({ step: "thanks", publicChoice: "facebook", stars: 4 });
  });

  it("ignores a second click when already on thanks", () => {
    const open = vi.fn();
    stubOpen(open);
    let state = selectStars(initialFlowState(), 5);
    const commit = (next: FlowState): void => {
      state = next;
    };
    completePublicChoice(state, "google", commit);
    completePublicChoice(state, "facebook", commit);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
