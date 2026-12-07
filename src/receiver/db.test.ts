import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { findAnswer, insertAnswer, listAnswers, openDb, storeAnswer } from "./db.js";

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

describe("storeAnswer updates", () => {
  const AT = "2026-01-15T10:00:00.000Z";

  it("updates only public choice, contact and consent", () => {
    const db = openDb(":memory:");
    const early = { ...BASE, details: "first", categoryScores: { noise: 1 as const } };
    expect(storeAnswer(db, early, AT)).toBe("inserted");
    expect(
      storeAnswer(
        db,
        {
          ...early,
          stars: 1,
          details: "overwrite",
          categoryScores: {},
          publicChoice: "google",
        },
        AT,
      ),
    ).toBe("updated");
    expect(findAnswer(db, BASE.id)).toEqual({ ...early, publicChoice: "google" });
  });

  it("never clears contact or public choice", () => {
    const db = openDb(":memory:");
    const withData = {
      ...BASE,
      contact: "test@example.com",
      contactConsent: true,
      publicChoice: "facebook" as const,
    };
    storeAnswer(db, withData, AT);
    expect(
      storeAnswer(db, { ...withData, contact: "", contactConsent: false, publicChoice: null }, AT),
    ).toBe("duplicate");
    expect(findAnswer(db, BASE.id)?.contact).toBe("test@example.com");
    expect(findAnswer(db, BASE.id)?.publicChoice).toBe("facebook");
  });

  it("returns duplicate when a late early copy arrives after contact was stored", () => {
    const db = openDb(":memory:");
    const early = { ...BASE, categoryScores: { room: 2 as const } };
    storeAnswer(db, early, AT);
    storeAnswer(db, { ...early, contact: "test@example.com", contactConsent: true }, AT);
    expect(storeAnswer(db, early, AT)).toBe("duplicate");
    expect(findAnswer(db, BASE.id)?.contact).toBe("test@example.com");
    expect(findAnswer(db, BASE.id)?.categoryScores).toEqual({ room: 2 });
  });
});

describe("categoryScores storage", () => {
  it("writes and reads categoryScores", () => {
    const db = openDb(":memory:");
    const answer: Answer = {
      ...BASE,
      categoryScores: { room: 4, restaurant: 2, spa: 5 },
    };
    insertAnswer(db, answer, "2026-01-15T10:00:00.000Z");
    expect(findAnswer(db, BASE.id)).toEqual(answer);
    expect(listAnswers(db, {})[0]?.categoryScores).toEqual(answer.categoryScores);
  });

  it("reads an empty object when scores were not stored", () => {
    const db = openDb(":memory:");
    insertAnswer(db, BASE, "2026-01-15T10:00:00.000Z");
    expect(findAnswer(db, BASE.id)?.categoryScores).toEqual({});
  });

  it("reads an empty object when stored JSON is invalid", () => {
    const db = openDb(":memory:");
    insertAnswer(db, BASE, "2026-01-15T10:00:00.000Z");
    db.prepare("UPDATE answers SET category_scores = ? WHERE id = ?").run("not-json", BASE.id);
    expect(findAnswer(db, BASE.id)?.categoryScores).toEqual({});
    db.prepare("UPDATE answers SET category_scores = ? WHERE id = ?").run("[]", BASE.id);
    expect(findAnswer(db, BASE.id)?.categoryScores).toEqual({});
  });

  it("migrates an old database without category_scores", () => {
    const dir = mkdtempSync(join(tmpdir(), "opinie-db-"));
    const path = join(dir, "answers.sqlite");
    try {
      const legacy = new DatabaseSync(path);
      legacy.exec(`
CREATE TABLE answers (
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
);`);
      legacy
        .prepare(
          `INSERT INTO answers (
          id, created_at, place, lang, stars, categories, details, room, contact,
          contact_consent, public_choice, received_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          BASE.id,
          BASE.createdAt,
          BASE.place,
          BASE.lang,
          BASE.stars,
          JSON.stringify(BASE.categories),
          "legacy-row",
          BASE.room,
          BASE.contact,
          0,
          null,
          "2026-01-15T10:00:00.000Z",
        );
      legacy.close();
      const db = openDb(path);
      expect(findAnswer(db, BASE.id)?.categoryScores).toEqual({});
      expect(findAnswer(db, BASE.id)?.details).toBe("legacy-row");
      db.close();
      const again = openDb(path);
      expect(findAnswer(again, BASE.id)?.categoryScores).toEqual({});
      const scoredId = "00000000-0000-4000-8000-000000000099";
      insertAnswer(
        again,
        { ...BASE, id: scoredId, categoryScores: { spa: 1 } },
        "2026-01-15T11:00:00.000Z",
      );
      expect(findAnswer(again, scoredId)?.categoryScores).toEqual({ spa: 1 });
      again.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
