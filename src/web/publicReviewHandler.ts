import type { PublicChoice } from "../shared/answer";
import { choosePublic, type FlowContext, type FlowState } from "../shared/flow";
import { dispatchFlowAnswer } from "./dispatchAnswer";
import { reviewUrl, sendOnPublicClick } from "./reviewClick";
import type { StorageLike } from "./send";

/**
 * 4-star answers are sent on Send, with no publicChoice.
 * A later link click only opens the review site.
 * 5-star answers are sent once, when the guest picks Google or Facebook.
 * The review window opens in this call, before the send.
 * A window.open call after a slow send is blocked, and the choice screen is already gone.
 */
export function completePublicChoice(
  state: FlowState,
  choice: Exclude<PublicChoice, null>,
  ctx: FlowContext,
  storage: StorageLike,
  commit: (next: FlowState) => void,
): void {
  const next = choosePublic(state, choice);
  if (next === state) return;
  commit(next);
  openReviewUrl(reviewUrl(choice));
  if (sendOnPublicClick(state.stars)) void dispatchFlowAnswer(next, ctx, storage);
}

function openReviewUrl(url: string): void {
  window.open(url, "_blank", "noopener");
}
