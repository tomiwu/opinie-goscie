import type { NewAnswerDeps } from "../shared/answer";
import { endpoint } from "./feedbackEndpoint";
import { toAnswer, type FlowContext, type FlowState } from "../shared/flow";
import { sendAnswer, type StorageLike } from "./send";

export async function dispatchFlowAnswer(
  state: FlowState,
  ctx: FlowContext,
  storage: StorageLike,
  deps: NewAnswerDeps = {},
): Promise<void> {
  const answer = toAnswer(state, ctx, deps);
  await sendAnswer(answer, { fetch, storage, endpoint });
}
