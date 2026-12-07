import { DatabaseSync } from "node:sqlite";
import type { Answer } from "../shared/answer.js";
import type { DashboardFilters } from "./dashboardFilters.js";
import { warsawDayBoundsUtc } from "./formatWarsaw.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS answers (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  place TEXT NOT NULL,
  lang TEXT NOT NULL,
  stars INTEGER NOT NULL,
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
  return db;
}

export type StoreResult = "inserted" | "duplicate";

export function insertAnswer(db: DatabaseSync, answer: Answer, receivedAt: string): StoreResult {
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO answers (
      id, created_at, place, lang, stars, categories, details, room, contact,
      contact_consent, public_choice, received_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    answer.id,
    answer.createdAt,
    answer.place,
    answer.lang,
    answer.stars,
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

export function findAnswer(db: DatabaseSync, id: string): Answer | null {
  const row = db
    .prepare(
      `SELECT id, created_at, place, lang, stars, categories, details, room, contact,
              contact_consent, public_choice
       FROM answers WHERE id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return rowToAnswer(row);
}

export type StoredAnswerRow = Answer & { receivedAt: string };

export type StarCounts = Record<1 | 2 | 3 | 4 | 5, number>;

export function listAnswers(db: DatabaseSync, filters: DashboardFilters): StoredAnswerRow[] {
  const { sql, params } = buildListQuery(filters, true);
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(rowToStored);
}

export function countStars(db: DatabaseSync, filters: DashboardFilters): StarCounts {
  const params: (string | number)[] = [];
  const where = whereClauses(filters, false, params);
  const base = "SELECT stars, COUNT(*) AS c FROM answers";
  const sql =
    where.length === 0
      ? `${base} GROUP BY stars ORDER BY stars DESC`
      : `${base} WHERE ${where.join(" AND ")} GROUP BY stars ORDER BY stars DESC`;
  const rows = db.prepare(sql).all(...params) as { stars: number; c: number }[];
  return rowsToStarCounts(rows);
}

function rowsToStarCounts(rows: { stars: number; c: number }[]): StarCounts {
  const counts: StarCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of rows) {
    const star = row.stars;
    if (star >= 1 && star <= 5) counts[star as 1 | 2 | 3 | 4 | 5] = row.c;
  }
  return counts;
}

type QueryParts = { sql: string; params: (string | number)[] };

function buildListQuery(filters: DashboardFilters, includeStarFilter: boolean): QueryParts {
  const params: (string | number)[] = [];
  const where = whereClauses(filters, includeStarFilter, params);
  const sql =
    where.length === 0
      ? "SELECT id, created_at, place, lang, stars, categories, details, room, contact, contact_consent, public_choice, received_at FROM answers"
      : `SELECT id, created_at, place, lang, stars, categories, details, room, contact, contact_consent, public_choice, received_at FROM answers WHERE ${where.join(" AND ")}`;
  const ordered = includeStarFilter ? `${sql} ORDER BY received_at DESC` : sql;
  return { sql: ordered, params };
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
    details: String(row["details"]),
    room: String(row["room"]),
    contact: String(row["contact"]),
    contactConsent: Number(row["contact_consent"]) === 1,
    publicChoice: (row["public_choice"] as Answer["publicChoice"]) ?? null,
  };
}
