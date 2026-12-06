import { describe, expect, it } from "vitest";
import { categoryLabelKey, withCategory } from "./lowScoreCategories";

describe("low score categories", () => {
  it("maps each category to an i18n key", () => {
    expect(categoryLabelKey("room")).toBe("categoryRoom");
    expect(categoryLabelKey("noise")).toBe("categoryNoise");
  });

  it("adds and removes a category from the checkbox", () => {
    expect(withCategory([], "room", true)).toEqual(["room"]);
    expect(withCategory(["room"], "staff", true)).toEqual(["room", "staff"]);
    expect(withCategory(["room", "staff"], "room", false)).toEqual(["staff"]);
  });

  it("keeps the same categories when the checkbox already matches", () => {
    expect(withCategory(["room"], "room", true)).toEqual(["room"]);
    expect(withCategory(["room"], "staff", false)).toEqual(["room"]);
  });
});
