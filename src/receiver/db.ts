import { DatabaseSync } from "node:sqlite";
import type { Answer } from "../shared/answer.js";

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

export function storeAnswer(db: DatabaseSync, id: string): Answer | null {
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
