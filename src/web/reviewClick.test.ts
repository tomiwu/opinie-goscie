import { describe, expect, it } from "vitest";
import { facebookReviewUrl, googleReviewUrl } from "../shared/config";
import { reviewUrl } from "./reviewClick";

describe("reviewUrl", () => {
  it("returns configured review URLs", () => {
    expect(reviewUrl("google")).toBe(googleReviewUrl);
    expect(reviewUrl("facebook")).toBe(facebookReviewUrl);
  });
});
