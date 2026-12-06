import type { PublicChoice } from "../shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import type { StarRating } from "../shared/flow";

export function reviewUrl(choice: Exclude<PublicChoice, null>): string {
  return choice === "google" ? googleReviewUrl : facebookReviewUrl;
}

export function sendOnPublicClick(stars: StarRating | null): boolean {
  return stars === 5;
}
