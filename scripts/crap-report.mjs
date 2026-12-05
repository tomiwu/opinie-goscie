// Read the crap4ts JSON report (with test runner noise before it) from stdin.
// Print each unit. Exit 1 when there are 0 units or a unit has CRAP >= the limit.
import { readFileSync } from "node:fs";

const MARKER = '{\n  "tool": "crap4ts"';

function readLimit(value = "6") {
  const limit = Number(value);
  if (!(limit > 0)) throw new Error(`CRAP_LIMIT "${value}" is not a positive number.`);
  return limit;
}

function parseReport(text) {
  const start = text.indexOf(MARKER);
  if (start < 0) throw new Error("No crap4ts JSON report found in the output.");
  const end = text.indexOf("\n}", start);
  if (end < 0) throw new Error("The crap4ts JSON report is cut off.");
  return JSON.parse(text.slice(start, end + 2));
}

function formatUnit(entry) {
  const crap = entry.crap.toFixed(2);
  return `${crap}\t${entry.module}.${entry.name}\t(complexity ${entry.complexity}, coverage ${entry.coverage}%)`;
}

function main() {
  const limit = readLimit(process.env.CRAP_LIMIT);
  const entries = parseReport(readFileSync(0, "utf8")).entries ?? [];
  if (entries.length === 0) {
    console.error("FAIL: the CRAP report has 0 units. An empty report is not a pass.");
    return 1;
  }
  const sorted = [...entries].sort((a, b) => b.crap - a.crap);
  for (const entry of sorted) console.log(formatUnit(entry));
  const bad = sorted.filter((entry) => entry.crap >= limit);
  for (const entry of bad) console.error(`FAIL: CRAP >= ${limit}: ${entry.module}.${entry.name}`);
  console.log(`${entries.length} units, ${bad.length} over the limit (${limit}).`);
  return bad.length === 0 ? 0 : 1;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
}
