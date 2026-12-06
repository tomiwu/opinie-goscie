/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFlowState, selectStars } from "../shared/flow";
import * as dispatch from "./dispatchAnswer";
import { completeLowScoreSubmit } from "./lowScoreSubmit";
import { TEST_ANSWERS_KEY } from "./send";

const ctx = { place: "reception", lang: "en" as const };

describe("completeLowScoreSubmit", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
  });

  it("sends when the honeypot is empty", async () => {
    const start = selectStars(initialFlowState(), 2);
    let committed = start;
    await completeLowScoreSubmit(start, { categories: ["room"] }, "", ctx, localStorage, (next) => {
      committed = next;
    });
    expect(committed.step).toBe("thanks");
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });

  it("skips send when the honeypot is filled", async () => {
    const start = selectStars(initialFlowState(), 2);
    await completeLowScoreSubmit(
      start,
      { categories: ["room"] },
      "bot",
      ctx,
      localStorage,
      () => {},
    );
    expect(dispatch.dispatchFlowAnswer).not.toHaveBeenCalled();
    expect(localStorage.getItem(TEST_ANSWERS_KEY)).toBeNull();
  });
});
