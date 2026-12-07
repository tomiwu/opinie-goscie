import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { findAnswer, insertAnswer, openDb } from "./db.js";
import { purge, purgeOptionsFromEnv, runPurgeOnce, scheduleRetentionPurge } from "./purge.js";

const BASE: Answer = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  createdAt: "2024-01-15T10:00:00.000Z",
  place: "reception",
  lang: "en",
  stars: 3,
  categories: ["room"],
  categoryScores: {},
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
    expect(purge(db, now, { answersMonths: 24, contactMonths: 12 })).toEqual({
      deleted: 0,
      contactCleared: 0,
    });
  });

  it("runPurgeOnce opens DATA_DIR from env", () => {
    const dataDir = mkdtempSync(join(tmpdir(), "receiver-purge-"));
    const counts = runPurgeOnce(now, { DATA_DIR: dataDir });
    expect(counts).toEqual({ deleted: 0, contactCleared: 0 });
  });

  it("reads retention months from env overrides", () => {
    expect(purgeOptionsFromEnv({})).toEqual({ answersMonths: 24, contactMonths: 12 });
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "36",
        RETENTION_CONTACT_MONTHS: "6",
      }),
    ).toEqual({ answersMonths: 36, contactMonths: 6 });
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "1200",
        RETENTION_CONTACT_MONTHS: "1",
      }),
    ).toEqual({ answersMonths: 1200, contactMonths: 1 });
  });

  it("uses the default months when the env value is not a whole number from 1 to 1200", () => {
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "6months",
        RETENTION_CONTACT_MONTHS: "0",
      }),
    ).toEqual({ answersMonths: 24, contactMonths: 12 });
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "-1",
        RETENTION_CONTACT_MONTHS: "10000000",
      }),
    ).toEqual({ answersMonths: 24, contactMonths: 12 });
    expect(
      purgeOptionsFromEnv({
        RETENTION_ANSWERS_MONTHS: "1201",
        RETENTION_CONTACT_MONTHS: "12abc",
      }),
    ).toEqual({ answersMonths: 24, contactMonths: 12 });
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

  it("keeps an answer that is exactly 24 months old and clears its contact", () => {
    const db = openDb(":memory:");
    const exact = "00000000-0000-4000-8000-000000000040";
    const older = "00000000-0000-4000-8000-000000000041";
    seed(db, exact, "2024-01-15T12:00:00.000Z");
    seed(db, older, "2024-01-15T11:59:59.999Z");
    const counts = purge(db, now, { answersMonths: 24, contactMonths: 12 });
    expect(counts).toEqual({ deleted: 1, contactCleared: 1 });
    const row = findAnswer(db, exact);
    expect(row?.contact).toBe("");
    expect(row?.contactConsent).toBe(false);
    expect(findAnswer(db, older)).toBeNull();
  });

  it("keeps contact that is exactly 12 months old", () => {
    const db = openDb(":memory:");
    const exact = "00000000-0000-4000-8000-000000000050";
    const older = "00000000-0000-4000-8000-000000000051";
    seed(db, exact, "2025-01-15T12:00:00.000Z");
    seed(db, older, "2025-01-15T11:59:59.999Z");
    const counts = purge(db, now, { answersMonths: 24, contactMonths: 12 });
    expect(counts).toEqual({ deleted: 0, contactCleared: 1 });
    expect(findAnswer(db, exact)?.contact).toBe("test@example.com");
    expect(findAnswer(db, exact)?.contactConsent).toBe(true);
    expect(findAnswer(db, older)?.contact).toBe("");
    expect(findAnswer(db, older)?.contactConsent).toBe(false);
  });

  it("uses the last day of a short month as the cutoff", () => {
    const db = openDb(":memory:");
    const now = new Date("2026-03-31T12:00:00.000Z");
    const onCutoff = "00000000-0000-4000-8000-000000000030";
    const beforeCutoff = "00000000-0000-4000-8000-000000000031";
    const later = "00000000-0000-4000-8000-000000000032";
    seed(db, onCutoff, "2026-02-28T12:00:00.000Z");
    seed(db, beforeCutoff, "2026-02-28T11:59:59.999Z");
    seed(db, later, "2026-03-01T12:00:00.000Z");
    const counts = purge(db, now, { answersMonths: 1, contactMonths: 1 });
    expect(counts).toEqual({ deleted: 1, contactCleared: 0 });
    expect(findAnswer(db, onCutoff)?.contact).toBe("test@example.com");
    expect(findAnswer(db, beforeCutoff)).toBeNull();
    expect(findAnswer(db, later)?.contact).toBe("test@example.com");
  });

  it("purges at start and again when the 24 hour timer fires", () => {
    const db = openDb(":memory:");
    const now = new Date("2099-06-15T00:00:00.000Z");
    const drop = "00000000-0000-4000-8000-000000000070";
    const keep = "00000000-0000-4000-8000-000000000071";
    const later = "00000000-0000-4000-8000-000000000072";
    seed(db, drop, "2099-05-14T00:00:00.000Z");
    seed(db, keep, "2099-05-15T00:00:00.000Z", {
      contact: "test@example.com",
      contactConsent: true,
    });
    let queued: (() => void) | undefined;
    let delay = 0;
    scheduleRetentionPurge(
      db,
      () => now,
      (fn, ms) => {
        queued = fn;
        delay = ms;
      },
      { RETENTION_ANSWERS_MONTHS: "1", RETENTION_CONTACT_MONTHS: "1" },
    );
    expect(delay).toBe(24 * 60 * 60 * 1000);
    expect(findAnswer(db, drop)).toBeNull();
    expect(findAnswer(db, keep)?.contact).toBe("test@example.com");
    seed(db, later, "2099-04-01T00:00:00.000Z");
    queued?.();
    expect(findAnswer(db, later)).toBeNull();
    expect(findAnswer(db, keep)?.contact).toBe("test@example.com");
  });

  it("treats 29 February as 28 February one year earlier", () => {
    const db = openDb(":memory:");
    const now = new Date("2024-02-29T12:00:00.000Z");
    const onCutoff = "00000000-0000-4000-8000-000000000033";
    const beforeCutoff = "00000000-0000-4000-8000-000000000034";
    seed(db, onCutoff, "2023-02-28T12:00:00.000Z");
    seed(db, beforeCutoff, "2023-02-28T11:59:59.999Z");
    const counts = purge(db, now, { answersMonths: 12, contactMonths: 12 });
    expect(counts.deleted).toBe(1);
    expect(findAnswer(db, onCutoff)).not.toBeNull();
    expect(findAnswer(db, beforeCutoff)).toBeNull();
  });
});
