import {
  declineContact,
  shouldDispatchOnContactComplete,
  shouldDispatchOnEnterInvite,
  submitAreas,
  submitContact,
  type AreasSubmit,
  type ContactSubmit,
  type FlowContext,
  type FlowState,
} from "../shared/flow.js";
import { dispatchFlowAnswer } from "./dispatchAnswer.js";
import { isHoneypotFilled } from "./honeypot.js";
import type { StorageLike } from "./send.js";

export async function continueFromAreas(
  state: FlowState,
  fields: AreasSubmit,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  const prev = state.step;
  const next = submitAreas(state, fields);
  commit(next);
  if (next !== state && shouldDispatchOnEnterInvite(next.step, prev)) {
    await dispatchFlowAnswer(next, ctx, storage);
  }
}

export async function completeContactStep(
  state: FlowState,
  fields: ContactSubmit,
  honeypot: string,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  const prev = state.step;
  const next = submitContact(state, fields);
  commit(next);
  if (
    next !== state &&
    shouldDispatchOnContactComplete(next.step, prev) &&
    !isHoneypotFilled(honeypot)
  ) {
    await dispatchFlowAnswer(next, ctx, storage);
  }
}

export async function skipContactStep(
  state: FlowState,
  honeypot: string,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  const prev = state.step;
  const next = declineContact(state);
  commit(next);
  if (
    next !== state &&
    shouldDispatchOnContactComplete(next.step, prev) &&
    !isHoneypotFilled(honeypot)
  ) {
    await dispatchFlowAnswer(next, ctx, storage);
  }
}

export async function dispatchInviteIfNeeded(
  state: FlowState,
  prev: FlowState,
  ctx: FlowContext,
  storage: StorageLike,
): Promise<void> {
  if (shouldDispatchOnEnterInvite(state.step, prev.step)) {
    await dispatchFlowAnswer(state, ctx, storage);
  }
}
