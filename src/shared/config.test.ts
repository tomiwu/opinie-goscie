import { describe, expect, it } from "vitest";
import { AREAS, areasForPlace } from "./config";

describe("AREAS", () => {
  it("lists all six area ids in config order", () => {
    expect(AREAS).toEqual(["room", "cleanliness", "restaurant", "staff", "spa", "noise"]);
  });
});

describe("areasForPlace", () => {
  it("returns all six areas for reception and unknown place", () => {
    expect(areasForPlace("reception")).toEqual([...AREAS]);
    expect(areasForPlace("unknown")).toEqual([...AREAS]);
    expect(areasForPlace("ballroom")).toEqual([...AREAS]);
  });

  it("returns four areas for restaurant in config order", () => {
    expect(areasForPlace("restaurant")).toEqual(["restaurant", "staff", "cleanliness", "noise"]);
  });

  it("returns all six areas for a prototype name", () => {
    expect(areasForPlace("toString")).toEqual([...AREAS]);
    expect(areasForPlace("constructor")).toEqual([...AREAS]);
    expect(areasForPlace("__proto__")).toEqual([...AREAS]);
  });
});
