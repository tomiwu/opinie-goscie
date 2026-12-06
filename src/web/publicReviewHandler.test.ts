import { afterEach, describe, expect, it, vi } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { initialFlowState, selectStars, submitMid, type FlowState } from "../shared/flow";
import { completePublicChoice } from "./publicReviewHandler";
import { TEST_ANSWERS_KEY, type StorageLike } from "./send";

const ctx = { place: "reception", lang: "en" as const };

function memory(): StorageLike & { answers(): unknown[] } {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    answers(): unknown[] {
      const raw = store.get(TEST_ANSWERS_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as unknown[];
    },
  };
}

function stubOpen(open: () => void): void {
  vi.stubGlobal("window", { open });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("completePublicChoice", () => {
  it("opens the review window before it sends a 5-star answer", () => {
    const order: string[] = [];
    stubOpen(() => {
      order.push("open");
    });
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        order.push("send");
      },
    };
    completePublicChoice(selectStars(initialFlowState(), 5), "google", ctx, storage, () => {
      order.push("commit");
    });
    expect(order).toEqual(["commit", "open", "send"]);
  });

  it("opens the configured Google review URL", () => {
    const open = vi.fn();
    stubOpen(open);
    completePublicChoice(selectStars(initialFlowState(), 5), "google", ctx, memory(), () => {});
    expect(open).toHaveBeenCalledWith(googleReviewUrl, "_blank", "noopener");
  });

  it("opens the Facebook review and does not send a 4-star answer", () => {
    const open = vi.fn();
    stubOpen(open);
    const storage = memory();
    const state = submitMid(selectStars(initialFlowState(), 4), {
      midText: "Quiet",
      room: "101",
    });
    let committed: FlowState | null = null;
    completePublicChoice(state, "facebook", ctx, storage, (next) => {
      committed = next;
    });
    expect(open).toHaveBeenCalledWith(facebookReviewUrl, "_blank", "noopener");
    expect(committed).toMatchObject({ step: "thanks", publicChoice: "facebook", stars: 4 });
    expect(storage.answers()).toEqual([]);
  });

  it("sends one 5-star answer when the guest picks a link twice", () => {
    const open = vi.fn();
    stubOpen(open);
    const storage = memory();
    let state = selectStars(initialFlowState(), 5);
    const commit = (next: FlowState): void => {
      state = next;
    };
    completePublicChoice(state, "google", ctx, storage, commit);
    completePublicChoice(state, "facebook", ctx, storage, commit);
    expect(open).toHaveBeenCalledTimes(1);
    expect(storage.answers()).toHaveLength(1);
    expect(storage.answers()[0]).toMatchObject({ stars: 5, publicChoice: "google" });
  });
});
