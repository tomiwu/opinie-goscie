import { describe, expect, it } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { reviewUrl, sendOnPublicClick } from "./reviewClick";

describe("reviewUrl", () => {
  it("returns configured review URLs", () => {
    expect(reviewUrl("google")).toBe(googleReviewUrl);
    expect(reviewUrl("facebook")).toBe(facebookReviewUrl);
  });
});

describe("sendOnPublicClick", () => {
  it("is always false because send happens on invite entry", () => {
    expect(sendOnPublicClick()).toBe(false);
  });
});
