import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

interface Unit {
  name: string;
  module: string;
  complexity: number;
  coverage: number;
  crap: number;
}

function unit(name: string, crap: number): Unit {
  return { name, module: "shared.demo", complexity: 1, coverage: 100, crap };
}

function report(entries: Unit[]): string {
  const json = JSON.stringify({ tool: "crap4ts", entries }, null, 2);
  return `RUN v5\n some test runner noise\n${json}\n`;
}

function run(input: string, limit = "6") {
  const result = spawnSync("node", ["scripts/crap-report.mjs"], {
    input,
    encoding: "utf8",
    env: { ...process.env, CRAP_LIMIT: limit },
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

describe("crap report check", () => {
  it("passes when every unit is below the limit", () => {
    const result = run(report([unit("small", 3), unit("tiny", 1)]));
    expect(result.code).toBe(0);
    expect(result.out).toContain("shared.demo.small");
  });

  it("fails when a unit has CRAP at the limit", () => {
    const result = run(report([unit("small", 1), unit("big", 6)]));
    expect(result.code).toBe(1);
    expect(result.err).toContain("shared.demo.big");
  });

  it("fails when the report has 0 units", () => {
    const result = run(report([]));
    expect(result.code).toBe(1);
    expect(result.err).toContain("0 units");
  });

  it("fails when there is no report", () => {
    const result = run("tests crashed\n");
    expect(result.code).toBe(1);
    expect(result.err).toContain("No crap4ts JSON report");
  });

  it("ignores text after the report", () => {
    const input = `${report([unit("big", 9)])}CI failed: 1 function(s) exceed CRAP threshold of 6\n`;
    const result = run(input);
    expect(result.code).toBe(1);
    expect(result.err).toContain("shared.demo.big");
  });

  it("fails when the report is cut off", () => {
    const result = run('{\n  "tool": "crap4ts",\n  "entries": [');
    expect(result.code).toBe(1);
    expect(result.err).toContain("cut off");
  });

  it("uses CRAP_LIMIT from the environment", () => {
    expect(run(report([unit("mid", 4)]), "5").code).toBe(0);
    expect(run(report([unit("mid", 4)]), "4").code).toBe(1);
  });

  it.each(["abc", "", "0", "-1"])("fails when CRAP_LIMIT is %j", (limit) => {
    const result = run(report([unit("big", 90)]), limit);
    expect(result.code).toBe(1);
    expect(result.err).toContain("is not a positive number");
  });
});
