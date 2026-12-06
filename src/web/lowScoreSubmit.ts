import { submitLow, type FlowContext, type FlowState, type LowSubmit } from "../shared/flow";
import { dispatchFlowAnswer } from "./dispatchAnswer";
import { isHoneypotFilled } from "./honeypot";
import type { StorageLike } from "./send";

export async function completeLowScoreSubmit(
  state: FlowState,
  fields: LowSubmit,
  honeypot: string,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  const next = submitLow(state, fields);
  commit(next);
  if (next !== state && !isHoneypotFilled(honeypot)) {
    await dispatchFlowAnswer(next, ctx, storage);
  }
}
