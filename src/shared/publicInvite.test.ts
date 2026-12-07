import { describe, expect, it } from "vitest";
import { shouldInvitePublic } from "./publicInvite";

describe("shouldInvitePublic", () => {
  it("returns true for overall 5 without area scores", () => {
    expect(shouldInvitePublic(5, {})).toBe(true);
  });

  it("returns true when overall is 3 and every rated area is 4 or 5", () => {
    expect(shouldInvitePublic(3, { room: 4, cleanliness: 5, restaurant: 4 })).toBe(true);
  });

  it("returns false when overall is 3 and one rated area is 2", () => {
    expect(shouldInvitePublic(3, { room: 4, staff: 2 })).toBe(false);
  });

  it("returns true when overall is 4 and no area is rated", () => {
    expect(shouldInvitePublic(4, {})).toBe(true);
  });

  it("returns false when overall is 2 and no area is rated", () => {
    expect(shouldInvitePublic(2, {})).toBe(false);
  });

  it("returns false when any rated area is 1 or 3 even if overall is 4", () => {
    expect(shouldInvitePublic(4, { noise: 3 })).toBe(false);
    expect(shouldInvitePublic(4, { spa: 1 })).toBe(false);
  });

  it("returns true when every rated area is 4 or 5", () => {
    expect(shouldInvitePublic(1, { room: 5, staff: 4 })).toBe(true);
  });
});
