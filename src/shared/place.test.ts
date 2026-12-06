import { describe, expect, it } from "vitest";
import { places } from "./config";
import { parsePlace } from "./place";

describe("parsePlace", () => {
  it("returns a known place id from the query string", () => {
    expect(parsePlace("?place=reception", places)).toBe("reception");
    expect(parsePlace("place=restaurant&x=1", places)).toBe("restaurant");
  });

  it("returns unknown for a place not in config", () => {
    expect(parsePlace("?place=ballroom", places)).toBe("unknown");
  });

  it("returns unknown when place is missing", () => {
    expect(parsePlace("", places)).toBe("unknown");
    expect(parsePlace("?foo=bar", places)).toBe("unknown");
  });

  it("returns unknown for bad characters", () => {
    expect(parsePlace("?place=Recęption", places)).toBe("unknown");
    expect(parsePlace("?place=recep tion", places)).toBe("unknown");
    expect(parsePlace("?place=!!!", places)).toBe("unknown");
  });

  it("returns unknown for a prototype name", () => {
    expect(parsePlace("?place=toString", places)).toBe("unknown");
    expect(parsePlace("?place=constructor", places)).toBe("unknown");
  });
});
