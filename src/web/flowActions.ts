import {
  declineContact,
  shouldDispatchOnEnterContact,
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
  const next = submitAreas(state, fields);
  commit(next);
  if (next === state) return;
  if (shouldDispatchOnEnterInvite(next.step, state.step)) {
    await dispatchFlowAnswer(next, ctx, storage);
    return;
  }
  if (shouldDispatchOnEnterContact(next.step, state.step)) {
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
  await finishContact(state, submitContact(state, fields), honeypot, ctx, storage, commit);
}

export async function skipContactStep(
  state: FlowState,
  honeypot: string,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  await finishContact(state, declineContact(state), honeypot, ctx, storage, commit);
}

async function finishContact(
  prev: FlowState,
  next: FlowState,
  honeypot: string,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  commit(next);
  if (next === prev || isHoneypotFilled(honeypot)) return;
  await dispatchFlowAnswer(next, ctx, storage);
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
