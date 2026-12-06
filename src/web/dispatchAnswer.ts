import type { NewAnswerDeps } from "../shared/answer";
import { endpoint } from "../shared/config";
import { toAnswer, type FlowContext, type FlowState } from "../shared/flow";
import { sendAnswer, type SendDeps, type StorageLike } from "./send";

export function buildSendDeps(storage: StorageLike): SendDeps {
  return { fetch, storage, endpoint };
}

export async function dispatchFlowAnswer(
  state: FlowState,
  ctx: FlowContext,
  storage: StorageLike,
  deps: NewAnswerDeps = {},
): Promise<void> {
  const answer = toAnswer(state, ctx, deps);
  await sendAnswer(answer, buildSendDeps(storage));
}
