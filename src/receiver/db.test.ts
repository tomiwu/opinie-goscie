import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { insertAnswer, listAnswers, openDb } from "./db.js";

const BASE: Answer = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: "2026-01-15T10:00:00.000Z",
  place: "reception",
  lang: "en",
  stars: 3,
  categories: ["room"],
  categoryScores: {},
  details: "in-range",
  room: "101",
  contact: "",
  contactConsent: false,
  publicChoice: null,
};

describe("listAnswers date filters", () => {
  it("filters by Warsaw calendar day on received_at", () => {
    const db = openDb(":memory:");
    db.prepare(
      `INSERT INTO answers (
        id, created_at, place, lang, stars, categories, details, room, contact,
        contact_consent, public_choice, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      BASE.id,
      BASE.createdAt,
      BASE.place,
      BASE.lang,
      BASE.stars,
      JSON.stringify(BASE.categories),
      BASE.details,
      BASE.room,
      BASE.contact,
      0,
      null,
      "2026-01-15T10:00:00.000Z",
    );
    db.prepare(
      `INSERT INTO answers (
        id, created_at, place, lang, stars, categories, details, room, contact,
        contact_consent, public_choice, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "00000000-0000-4000-8000-000000000002",
      BASE.createdAt,
      BASE.place,
      BASE.lang,
      BASE.stars,
      JSON.stringify(BASE.categories),
      "out-of-range",
      BASE.room,
      BASE.contact,
      0,
      null,
      "2026-01-20T10:00:00.000Z",
    );
    const rows = listAnswers(db, { from: "2026-01-15", to: "2026-01-15" });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.details).toBe("in-range");
  });

  it("includes Warsaw midnight and excludes the next midnight", () => {
    const db = openDb(":memory:");
    insertAnswer(
      db,
      row("00000000-0000-4000-8000-000000000010", "start"),
      "2026-01-14T23:00:00.000Z",
    );
    insertAnswer(
      db,
      row("00000000-0000-4000-8000-000000000011", "end"),
      "2026-01-15T22:59:59.999Z",
    );
    insertAnswer(
      db,
      row("00000000-0000-4000-8000-000000000012", "next"),
      "2026-01-15T23:00:00.000Z",
    );
    const rows = listAnswers(db, { from: "2026-01-15", to: "2026-01-15" });
    expect(rows.map((item) => item.details)).toEqual(["end", "start"]);
  });
});

function row(id: string, details: string): Answer {
  return { ...BASE, id, details };
}
