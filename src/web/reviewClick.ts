import type { PublicChoice } from "../shared/answer";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";

export function reviewUrl(choice: Exclude<PublicChoice, null>): string {
  return choice === "google" ? googleReviewUrl : facebookReviewUrl;
}

export function sendOnPublicClick(): boolean {
  return false;
}
