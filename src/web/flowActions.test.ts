import { afterEach, describe, expect, it, vi } from "vitest";
import { initialFlowState, selectStars, submitAreas, type FlowContext } from "../shared/flow";
import * as dispatch from "./dispatchAnswer";
import { completeContactStep, continueFromAreas, skipContactStep } from "./flowActions";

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

describe("flowActions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("dispatches when continuing from areas to invite", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    const start = selectStars(initialFlowState(), 4);
    await continueFromAreas(start, { categoryScores: {} }, ctx, memory(), () => {});
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });

  it("dispatches after contact submit", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    const contact = submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { spa: 2 } });
    await completeContactStep(
      contact,
      { contact: "test@example.com", contactConsent: true },
      "",
      ctx,
      memory(),
      () => {},
    );
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });

  it("dispatches after contact decline", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    const contact = submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { spa: 2 } });
    await skipContactStep(contact, "", ctx, memory(), () => {});
    expect(dispatch.dispatchFlowAnswer).toHaveBeenCalledTimes(1);
  });

  it("does not dispatch when areas lead to contact", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    const start = selectStars(initialFlowState(), 2);
    await continueFromAreas(start, { categoryScores: { spa: 1 } }, ctx, memory(), () => {});
    expect(dispatch.dispatchFlowAnswer).not.toHaveBeenCalled();
  });

  it("skips dispatch when honeypot is filled", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    const contact = submitAreas(selectStars(initialFlowState(), 2), { categoryScores: { spa: 2 } });
    await skipContactStep(contact, "bot", ctx, memory(), () => {});
    await completeContactStep(
      contact,
      { contact: "test@example.com", contactConsent: true },
      "bot",
      ctx,
      memory(),
      () => {},
    );
    expect(dispatch.dispatchFlowAnswer).not.toHaveBeenCalled();
  });

  it("does not dispatch when the step is not contact", async () => {
    vi.spyOn(dispatch, "dispatchFlowAnswer").mockResolvedValue(undefined);
    await skipContactStep(initialFlowState(), "", ctx, memory(), () => {});
    expect(dispatch.dispatchFlowAnswer).not.toHaveBeenCalled();
  });
});
