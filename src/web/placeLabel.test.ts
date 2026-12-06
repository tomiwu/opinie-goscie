import { describe, expect, it } from "vitest";
import { places } from "../shared/config";
import { placeDisplayLabel } from "./placeLabel";

describe("placeDisplayLabel", () => {
  it("returns a label for a known place", () => {
    expect(placeDisplayLabel("reception", "en", places)).toBe("Reception");
  });

  it("returns null for unknown", () => {
    expect(placeDisplayLabel("unknown", "pl", places)).toBeNull();
  });
});
