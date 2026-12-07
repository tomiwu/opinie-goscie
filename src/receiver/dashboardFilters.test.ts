import { describe, expect, it } from "vitest";
import { parseDashboardFilters } from "./dashboardFilters.js";

describe("parseDashboardFilters", () => {
  it("parses star, place and date filters", () => {
    const params = new URLSearchParams("stars=low&place=reception&from=2026-01-01&to=2026-01-31");
    expect(parseDashboardFilters(params)).toEqual({
      stars: "low",
      place: "reception",
      from: "2026-01-01",
      to: "2026-01-31",
    });
  });

  it("parses numeric stars 1 through 5", () => {
    expect(parseDashboardFilters(new URLSearchParams("stars=4")).stars).toBe(4);
  });

  it("ignores invalid filter values", () => {
    expect(parseDashboardFilters(new URLSearchParams("stars=9")).stars).toBeUndefined();
    expect(parseDashboardFilters(new URLSearchParams("place=evil!")).place).toBeUndefined();
  });
});
