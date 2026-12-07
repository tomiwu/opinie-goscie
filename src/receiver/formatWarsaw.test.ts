import { describe, expect, it } from "vitest";
import { formatWarsawDateTime, warsawDayBoundsUtc } from "./formatWarsaw.js";

describe("formatWarsawDateTime", () => {
  it("formats a UTC instant in Europe/Warsaw", () => {
    const text = formatWarsawDateTime("2026-01-15T12:00:00.000Z");
    expect(text).toMatch(/15/);
    expect(text).toMatch(/01/);
    expect(text).toMatch(/2026/);
  });
});

describe("warsawDayBoundsUtc", () => {
  it("returns UTC bounds for a Warsaw calendar day", () => {
    expect(warsawDayBoundsUtc("2026-01-15", false)).toBe("2026-01-14T23:00:00.000Z");
    expect(warsawDayBoundsUtc("2026-01-15", true)).toBe("2026-01-15T22:59:59.999Z");
    expect(formatWarsawDateTime("2026-01-15T22:59:59.999Z")).toMatch(/15[./]01[./]2026/);
    expect(warsawDayBoundsUtc("2026-03-29", true)).toBe("2026-03-29T21:59:59.999Z");
    expect(warsawDayBoundsUtc("2026-10-25", true)).toBe("2026-10-25T22:59:59.999Z");
  });
});
