import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { envInt, envText } from "./env.js";
import { openDb } from "./db.js";

export type PurgeOptions = {
  answersMonths: number;
  contactMonths: number;
};

export type PurgeCounts = {
  deleted: number;
  contactCleared: number;
};

export function purge(db: DatabaseSync, now: Date, options: PurgeOptions): PurgeCounts {
  const deleted = deleteOlderThan(db, cutoffIso(now, options.answersMonths));
  const contactCleared = clearContactOlderThan(db, cutoffIso(now, options.contactMonths));
  return { deleted, contactCleared };
}

function cutoffIso(now: Date, months: number): string {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString();
}

function deleteOlderThan(db: DatabaseSync, cutoff: string): number {
  const info = db.prepare("DELETE FROM answers WHERE received_at < ?").run(cutoff);
  return Number(info.changes);
}

function clearContactOlderThan(db: DatabaseSync, cutoff: string): number {
  const info = db
    .prepare(
      `UPDATE answers
       SET contact = '', contact_consent = 0
       WHERE received_at < ? AND (contact <> '' OR contact_consent = 1)`,
    )
    .run(cutoff);
  return Number(info.changes);
}

export const DEFAULT_ANSWERS_MONTHS = 24;
export const DEFAULT_CONTACT_MONTHS = 12;

export function purgeOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): PurgeOptions {
  return {
    answersMonths: envInt(env, "RETENTION_ANSWERS_MONTHS", DEFAULT_ANSWERS_MONTHS),
    contactMonths: envInt(env, "RETENTION_CONTACT_MONTHS", DEFAULT_CONTACT_MONTHS),
  };
}

const DEFAULT_DATA_DIR = "./receiver-data";

export function runPurgeOnce(
  now: Date = new Date(),
  env: NodeJS.ProcessEnv = process.env,
): PurgeCounts {
  const dataDir = envText(env, "DATA_DIR", DEFAULT_DATA_DIR);
  mkdirSync(dataDir, { recursive: true });
  const db = openDb(join(dataDir, "answers.sqlite"));
  return purge(db, now, purgeOptionsFromEnv(env));
}
