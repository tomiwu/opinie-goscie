import { describe, expect, it } from "vitest";
import { categoryLabelKey, toggleCategory } from "./lowScoreCategories";

describe("low score categories", () => {
  it("maps each category to an i18n key", () => {
    expect(categoryLabelKey("room")).toBe("categoryRoom");
    expect(categoryLabelKey("noise")).toBe("categoryNoise");
  });

  it("adds and removes categories", () => {
    expect(toggleCategory([], "room")).toEqual(["room"]);
    expect(toggleCategory(["room"], "staff")).toEqual(["room", "staff"]);
    expect(toggleCategory(["room", "staff"], "room")).toEqual(["staff"]);
  });
});
