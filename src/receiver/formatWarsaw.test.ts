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
  it("returns ISO bounds for a calendar day in Warsaw", () => {
    const start = warsawDayBoundsUtc("2026-01-15", false);
    const end = warsawDayBoundsUtc("2026-01-15", true);
    expect(start < end).toBe(true);
    expect(formatWarsawDateTime(start)).toMatch(/15[./]01[./]2026/);
  });
});
