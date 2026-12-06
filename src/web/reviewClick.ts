import type { PublicChoice } from "../shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import type { StarRating } from "../shared/flow";

export function reviewUrl(choice: Exclude<PublicChoice, null>): string {
  return choice === "google" ? googleReviewUrl : facebookReviewUrl;
}

/** 5-star answers are sent when the guest picks a public link. 4-star answers are sent on "Send" only. */
export function sendOnPublicClick(stars: StarRating | null): boolean {
  return stars === 5;
}
