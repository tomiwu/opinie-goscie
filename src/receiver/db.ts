import { DatabaseSync } from "node:sqlite";
import type { Answer } from "../shared/answer.js";
import { applyUpdatePatch, computeUpdatePatch, patchIsEmpty } from "./answerUpdate.js";
import type { DashboardFilters } from "./dashboardFilters.js";
import { warsawDayBoundsUtc } from "./formatWarsaw.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS answers (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  place TEXT NOT NULL,
  lang TEXT NOT NULL,
  stars INTEGER NOT NULL,
  category_scores TEXT NOT NULL DEFAULT '{}',
  categories TEXT NOT NULL,
  details TEXT NOT NULL,
  room TEXT NOT NULL,
  contact TEXT NOT NULL,
  contact_consent INTEGER NOT NULL,
  public_choice TEXT,
  received_at TEXT NOT NULL
);
`;

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  ensureCategoryScoresColumn(db);
  return db;
}

function ensureCategoryScoresColumn(db: DatabaseSync): void {
  if (hasColumn(db, "category_scores")) return;
  db.exec(`ALTER TABLE answers ADD COLUMN category_scores TEXT NOT NULL DEFAULT '{}'`);
}

function hasColumn(db: DatabaseSync, name: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(answers)`).all() as { name: string }[];
  return rows.some((row) => row.name === name);
}

export type StoreResult = "inserted" | "updated" | "duplicate";

export function storeAnswer(db: DatabaseSync, answer: Answer, receivedAt: string): StoreResult {
  const existing = findAnswer(db, answer.id);
  if (existing === null) return insertAnswer(db, answer, receivedAt);
  return applyUpdate(db, existing, answer);
}

export function insertAnswer(db: DatabaseSync, answer: Answer, receivedAt: string): StoreResult {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO answers (
      id, created_at, place, lang, stars, category_scores, categories, details, room, contact,
      contact_consent, public_choice, received_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    answer.id,
    answer.createdAt,
    answer.place,
    answer.lang,
    answer.stars,
    JSON.stringify(answer.categoryScores),
    JSON.stringify(answer.categories),
    answer.details,
    answer.room,
    answer.contact,
    answer.contactConsent ? 1 : 0,
    answer.publicChoice,
    receivedAt,
  );
  return info.changes > 0 ? "inserted" : "duplicate";
}

function applyUpdate(db: DatabaseSync, existing: Answer, incoming: Answer): StoreResult {
  const patch = computeUpdatePatch(existing, incoming);
  if (patchIsEmpty(patch)) return "duplicate";
  applyUpdatePatch(db, existing.id, patch);
  return "updated";
}

export function deleteAnswer(db: DatabaseSync, id: string): boolean {
  const info = db.prepare("DELETE FROM answers WHERE id = ?").run(id);
  return info.changes > 0;
}

export function findAnswer(db: DatabaseSync, id: string): Answer | null {
  const row = db
    .prepare(
      `SELECT id, created_at, place, lang, stars, category_scores, categories, details, room, contact,
              contact_consent, public_choice
       FROM answers WHERE id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return rowToAnswer(row);
}

export type StoredAnswerRow = Answer & { receivedAt: string };

export type StarCounts = Record<1 | 2 | 3 | 4 | 5, number>;

const LIST_SQL =
  "SELECT id, created_at, place, lang, stars, category_scores, categories, details, room, contact, contact_consent, public_choice, received_at FROM answers";
const COUNT_SQL = "SELECT stars, COUNT(*) AS c FROM answers";

export function listAnswers(db: DatabaseSync, filters: DashboardFilters): StoredAnswerRow[] {
  const params: (string | number)[] = [];
  const where = whereClauses(filters, true, params);
  const sql = `${appendWhere(LIST_SQL, where)} ORDER BY received_at DESC`;
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(rowToStored);
}

export function countStars(db: DatabaseSync, filters: DashboardFilters): StarCounts {
  const params: (string | number)[] = [];
  const where = whereClauses(filters, false, params);
  const sql = `${appendWhere(COUNT_SQL, where)} GROUP BY stars ORDER BY stars DESC`;
  const rows = db.prepare(sql).all(...params) as { stars: number; c: number }[];
  return rowsToStarCounts(rows);
}

function appendWhere(base: string, where: string[]): string {
  if (where.length === 0) return base;
  return `${base} WHERE ${where.join(" AND ")}`;
}

function rowsToStarCounts(rows: { stars: number; c: number }[]): StarCounts {
  const counts: StarCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of rows) {
    const star = row.stars;
    if (star >= 1 && star <= 5) counts[star as 1 | 2 | 3 | 4 | 5] = row.c;
  }
  return counts;
}

function whereClauses(
  filters: DashboardFilters,
  includeStarFilter: boolean,
  params: (string | number)[],
): string[] {
  const where: string[] = [];
  if (includeStarFilter) pushStarFilter(filters.stars, where, params);
  pushPlaceFilter(filters.place, where, params);
  pushDateFilters(filters, where, params);
  return where;
}

function pushStarFilter(
  stars: DashboardFilters["stars"],
  where: string[],
  params: (string | number)[],
): void {
  if (stars === undefined) return;
  if (stars === "low") {
    where.push("stars <= ?");
    params.push(3);
    return;
  }
  where.push("stars = ?");
  params.push(stars);
}

function pushPlaceFilter(
  place: string | undefined,
  where: string[],
  params: (string | number)[],
): void {
  if (place === undefined) return;
  where.push("place = ?");
  params.push(place);
}

function pushDateFilters(
  filters: DashboardFilters,
  where: string[],
  params: (string | number)[],
): void {
  if (filters.from !== undefined) {
    where.push("received_at >= ?");
    params.push(warsawDayBoundsUtc(filters.from, false));
  }
  if (filters.to !== undefined) {
    where.push("received_at <= ?");
    params.push(warsawDayBoundsUtc(filters.to, true));
  }
}

function rowToStored(row: Record<string, unknown>): StoredAnswerRow {
  return { ...rowToAnswer(row), receivedAt: String(row["received_at"]) };
}

function rowToAnswer(row: Record<string, unknown>): Answer {
  return {
    id: String(row["id"]),
    createdAt: String(row["created_at"]),
    place: String(row["place"]),
    lang: row["lang"] as Answer["lang"],
    stars: Number(row["stars"]) as Answer["stars"],
    categories: JSON.parse(String(row["categories"])) as Answer["categories"],
    categoryScores: readCategoryScores(row["category_scores"]),
    details: String(row["details"]),
    room: String(row["room"]),
    contact: String(row["contact"]),
    contactConsent: Number(row["contact_consent"]) === 1,
    publicChoice: (row["public_choice"] as Answer["publicChoice"]) ?? null,
  };
}

function readCategoryScores(raw: unknown): Answer["categoryScores"] {
  if (typeof raw !== "string") return {};
  return parseCategoryScores(raw);
}

function parseCategoryScores(text: string): Answer["categoryScores"] {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    return value as Answer["categoryScores"];
  } catch {
    return {};
  }
}
