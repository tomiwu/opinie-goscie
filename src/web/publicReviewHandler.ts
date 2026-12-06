import type { PublicChoice } from "../shared/answer";
import { choosePublic, type FlowContext, type FlowState } from "../shared/flow";
import { dispatchFlowAnswer } from "./dispatchAnswer";
import { reviewUrl, sendOnPublicClick } from "./reviewClick";
import type { StorageLike } from "./send";

export type PublicReviewResult = {
  next: FlowState;
  send: boolean;
  url: string;
};

/**
 * Four-star flow sends the answer on "Send" without publicChoice. A later link click only opens
 * the review site. Five-star flow sends once when the guest picks Google or Facebook.
 */
export function applyPublicChoice(
  state: FlowState,
  choice: Exclude<PublicChoice, null>,
): PublicReviewResult {
  const next = choosePublic(state, choice);
  const send = sendOnPublicClick(state.stars);
  return { next, send, url: reviewUrl(choice) };
}

export async function afterPublicChoice(
  result: PublicReviewResult,
  ctx: FlowContext,
  storage: StorageLike,
): Promise<FlowState> {
  if (result.send) await dispatchFlowAnswer(result.next, ctx, storage);
  return result.next;
}

export function openReviewUrl(url: string): void {
  window.open(url, "_blank", "noopener");
}
