import { describe, expect, it } from "vitest";
import { warnMissingDashboardToken } from "./dashboardWarn.js";

describe("warnMissingDashboardToken", () => {
  it("writes a warning when no token is set", () => {
    const lines: string[] = [];
    const original = process.stderr.write;
    process.stderr.write = ((chunk: string) => {
      lines.push(chunk);
      return true;
    }) as typeof process.stderr.write;
    try {
      warnMissingDashboardToken(undefined);
      expect(lines.join("")).toContain("DASHBOARD_TOKEN");
    } finally {
      process.stderr.write = original;
    }
  });

  it("stays silent when a token is set", () => {
    const lines: string[] = [];
    const original = process.stderr.write;
    process.stderr.write = ((chunk: string) => {
      lines.push(chunk);
      return true;
    }) as typeof process.stderr.write;
    try {
      warnMissingDashboardToken("secret");
      expect(lines).toHaveLength(0);
    } finally {
      process.stderr.write = original;
    }
  });
});
