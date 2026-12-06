import { describe, expect, it } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { reviewUrl, sendOnPublicClick } from "./reviewClick";

describe("reviewUrl", () => {
  it("returns configured URLs for each choice", () => {
    expect(reviewUrl("google")).toBe(googleReviewUrl);
    expect(reviewUrl("facebook")).toBe(facebookReviewUrl);
  });
});

describe("sendOnPublicClick", () => {
  it("is true only for 5 stars", () => {
    expect(sendOnPublicClick(5)).toBe(true);
    expect(sendOnPublicClick(4)).toBe(false);
    expect(sendOnPublicClick(3)).toBe(false);
    expect(sendOnPublicClick(null)).toBe(false);
  });
});
