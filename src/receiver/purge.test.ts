import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { findAnswer, insertAnswer, openDb } from "./db.js";
import { purge, purgeOptionsFromEnv, runPurgeOnce } from "./purge.js";

const BASE: Answer = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: "2024-01-15T10:00:00.000Z",
  place: "reception",
  lang: "en",
  stars: 3,
  categories: ["room"],
  details: "note",
  room: "101",
  contact: "test@example.com",
  contactConsent: true,
  publicChoice: null,
};

function seed(
  db: ReturnType<typeof openDb>,
  id: string,
  receivedAt: string,
  overrides: Partial<Answer> = {},
): void {
  insertAnswer(db, { ...BASE, id, ...overrides }, receivedAt);
}

describe("purge", () => {
  const now = new Date("2026-01-15T12:00:00.000Z");

  it("deletes answers older than answersMonths", () => {
    const db = openDb(":memory:");
    seed(db, "00000000-0000-4000-8000-000000000001", "2023-01-14T12:00:00.000Z");
    seed(db, "00000000-0000-4000-8000-000000000002", "2024-01-16T12:00:00.000Z");
    const counts = purge(db, now, { answersMonths: 24, contactMonths: 12 });
    expect(counts.deleted).toBe(1);
    expect(findAnswer(db, "00000000-0000-4000-8000-000000000001")).toBeNull();
    expect(findAnswer(db, "00000000-0000-4000-8000-000000000002")).not.toBeNull();
  });

  it("clears contact on answers older than contactMonths but younger than deletion", () => {
    const db = openDb(":memory:");
    const id = "00000000-0000-4000-8000-000000000010";
    seed(db, id, "2025-01-14T12:00:00.000Z", {
      contact: "test@example.com",
      contactConsent: true,
    });
    const counts = purge(db, now, { answersMonths: 24, contactMonths: 12 });
    expect(counts.deleted).toBe(0);
    expect(counts.contactCleared).toBe(1);
    const row = findAnswer(db, id);
    expect(row?.contact).toBe("");
    expect(row?.contactConsent).toBe(false);
    expect(row?.details).toBe("note");
  });

  it("runPurgeOnce opens DATA_DIR from env", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "receiver-purge-"));
    const counts = runPurgeOnce(now, { DATA_DIR: dataDir });
    expect(counts).toEqual({ deleted: 0, contactCleared: 0 });
  });

  it("reads retention months from env overrides", () => {
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "36",
        RETENTION_CONTACT_MONTHS: "6",
      }),
    ).toEqual({ answersMonths: 36, contactMonths: 6 });
  });

  it("does not clear contact on recent answers", () => {
    const db = openDb(":memory:");
    const id = "00000000-0000-4000-8000-000000000011";
    seed(db, id, "2026-01-10T12:00:00.000Z", {
      contact: "test@example.com",
      contactConsent: true,
    });
    const counts = purge(db, now, { answersMonths: 24, contactMonths: 12 });
    expect(counts.contactCleared).toBe(0);
    const row = findAnswer(db, id);
    expect(row?.contact).toBe("test@example.com");
    expect(row?.contactConsent).toBe(true);
  });
});
