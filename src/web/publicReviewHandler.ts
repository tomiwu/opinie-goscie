import type { PublicChoice } from "../shared/answer";
import { choosePublic, type FlowState } from "../shared/flow";
import { reviewUrl } from "./reviewClick";

/**
 * The answer is sent when the guest reaches the invite step.
 * A link click only opens the review site and records the choice in the UI.
 */
export function completePublicChoice(
  state: FlowState,
  choice: Exclude<PublicChoice, null>,
  commit: (next: FlowState) => void,
): void {
  const next = choosePublic(state, choice);
  if (next === state) return;
  commit(next);
  openReviewUrl(reviewUrl(choice));
}

function openReviewUrl(url: string): void {
  window.open(url, "_blank", "noopener");
}
