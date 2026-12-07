import { describe, expect, it } from "vitest";
import { areaLabelKey, areasLeadText, setAreaScore } from "./areaRatings";

describe("areaLabelKey", () => {
  it("uses stay-wide labels for reception", () => {
    expect(areaLabelKey("room", "reception")).toBe("categoryRoom");
    expect(areaLabelKey("noise", "reception")).toBe("categoryNoise");
  });

  it("uses restaurant labels for the restaurant place", () => {
    expect(areaLabelKey("restaurant", "restaurant")).toBe("categoryFoodDrink");
    expect(areaLabelKey("staff", "restaurant")).toBe("categoryService");
    expect(areaLabelKey("noise", "restaurant")).toBe("categoryAtmosphere");
  });

  it("uses the stay label when the restaurant list has no name for the area", () => {
    expect(areaLabelKey("room", "restaurant")).toBe("categoryRoom");
    expect(areaLabelKey("spa", "unknown")).toBe("categorySpa");
  });
});

describe("setAreaScore", () => {
  it("sets and clears a score", () => {
    const withScore = setAreaScore({}, "room", 4);
    expect(withScore).toEqual({ room: 4 });
    expect(setAreaScore(withScore, "room", null)).toEqual({});
  });
});

describe("areasLeadText", () => {
  it("replaces the overall star count", () => {
    expect(areasLeadText("en", 3)).toContain("3");
  });
});
