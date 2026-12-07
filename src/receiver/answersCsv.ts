import type { StoredAnswerRow } from "./db.js";

const BOM = "\uFEFF";
const SEP = ";";

const HEADERS = [
  "date",
  "place",
  "stars",
  "categories",
  "details",
  "room",
  "contact",
  "language",
] as const;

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
    row.categories.join(", "),
    row.details,
    row.room,
    row.contact,
    row.lang,
  ]
    .map(csvField)
    .join(SEP);
}

function csvField(value: string): string {
  if (!needsQuotes(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

function needsQuotes(value: string): boolean {
  return value.includes(SEP) || value.includes('"') || value.includes("\n") || value.includes("\r");
}
