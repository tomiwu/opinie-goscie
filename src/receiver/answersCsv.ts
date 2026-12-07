import { AREAS } from "../shared/config.js";
import type { StoredAnswerRow } from "./db.js";

const BOM = "\uFEFF";
const SEP = ";";

const HEADERS = [
  "date",
  "place",
  "stars",
  ...AREAS,
  "categories",
  "details",
  "room",
  "contact",
  "language",
];

export function renderAnswersCsv(
  rows: StoredAnswerRow[],
  formatDate: (iso: string) => string,
): string {
  const lines = [HEADERS.join(SEP), ...rows.map((row) => rowLine(row, formatDate))];
  return BOM + lines.join("\n") + "\n";
}

function rowLine(row: StoredAnswerRow, formatDate: (iso: string) => string): string {
  return [
    formatDate(row.receivedAt),
    row.place,
    String(row.stars),
    ...areaScoreCells(row),
    row.categories.join(", "),
    row.details,
    row.room,
    row.contact,
    row.lang,
  ]
    .map(csvField)
    .join(SEP);
}

function areaScoreCells(row: StoredAnswerRow): string[] {
  return AREAS.map((area) => {
    const score = row.categoryScores[area];
    return score === undefined ? "" : String(score);
  });
}

const EXCEL_FORMULA = /^[=+\-@\t\r]/;

function csvField(value: string): string {
  const text = excelText(value);
  if (!needsQuotes(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

function excelText(value: string): string {
  if (!EXCEL_FORMULA.test(value)) return value;
  return `'${value}`;
}

function needsQuotes(value: string): boolean {
  return value.includes(SEP) || value.includes('"') || value.includes("\n") || value.includes("\r");
}
