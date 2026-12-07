import type { PublicChoice } from "../shared/answer";
import { choosePublic, type FlowContext, type FlowState } from "../shared/flow";
import { dispatchFlowAnswer } from "./dispatchAnswer";
import { reviewUrl } from "./reviewClick";
import type { StorageLike } from "./send";

export async function completePublicChoice(
  state: FlowState,
  choice: Exclude<PublicChoice, null>,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): Promise<void> {
  const next = choosePublic(state, choice);
  if (next === state) return;
  commit(next);
  await dispatchFlowAnswer(next, ctx, storage);
  openReviewUrl(reviewUrl(choice));
}

function openReviewUrl(url: string): void {
  window.open(url, "_blank", "noopener");
}
