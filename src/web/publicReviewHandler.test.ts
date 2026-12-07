import { afterEach, describe, expect, it, vi } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import {
  initialFlowState,
  selectStars,
  submitAreas,
  type FlowContext,
  type FlowState,
} from "../shared/flow";
import * as dispatch from "./dispatchAnswer";
import { completePublicChoice } from "./publicReviewHandler";

const ctx: FlowContext = { place: "reception", lang: "en" };

const memory = (): Storage => {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
    removeItem: (key) => store.delete(key),
  };
};

function stubOpen(open: () => void): void {
  vi.stubGlobal("window", { open });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("completePublicChoice", () => {
  it("sends the answer with the public choice, opens the review window, then thanks", async () => {
    const order: string[] = [];
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockImplementation(async () => {
      order.push("send");
    });
    stubOpen(() => {
      order.push("open");
    });
    let committed: FlowState | null = null;
    await completePublicChoice(
      selectStars(initialFlowState(), 5),
      "google",
      ctx,
      memory(),
      (next) => {
        committed = next;
        order.push("commit");
      },
    );
    expect(order).toEqual(["commit", "send", "open"]);
    expect(committed).toMatchObject({ step: "thanks", publicChoice: "google" });
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });

  it("opens the configured Google review URL", async () => {
    const open = vi.fn();
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    stubOpen(open);
    await completePublicChoice(
      selectStars(initialFlowState(), 5),
      "google",
      ctx,
      memory(),
      () => {},
    );
    expect(open).toHaveBeenCalledWith(googleReviewUrl, "_blank", "noopener");
  });

  it("opens Facebook after an invited area path", async () => {
    const open = vi.fn();
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    stubOpen(open);
    const state = submitAreas(selectStars(initialFlowState(), 4), { categoryScores: {} });
    let committed = state;
    await completePublicChoice(state, "facebook", ctx, memory(), (next) => {
      committed = next;
    });
    expect(open).toHaveBeenCalledWith(facebookReviewUrl, "_blank", "noopener");
    expect(committed).toMatchObject({ step: "thanks", publicChoice: "facebook", stars: 4 });
  });

  it("ignores a second click when already on thanks", async () => {
    const open = vi.fn();
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    stubOpen(open);
    let state = selectStars(initialFlowState(), 5);
    const commit = (next: typeof state): void => {
      state = next;
    };
    await completePublicChoice(state, "google", ctx, memory(), commit);
    await completePublicChoice(state, "facebook", ctx, memory(), commit);
    expect(open).toHaveBeenCalledTimes(1);
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });
});
