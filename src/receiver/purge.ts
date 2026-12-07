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
  const day = now.getUTCDate();
  const shifted = new Date(now.getTime());
  shifted.setUTCDate(1);
  shifted.setUTCMonth(shifted.getUTCMonth() - months);
  shifted.setUTCDate(Math.min(day, lastUtcDay(shifted)));
  return shifted.toISOString();
}

function lastUtcDay(shifted: Date): number {
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0)).getUTCDate();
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
const MAX_RETENTION_MONTHS = 1200;

export function purgeOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): PurgeOptions {
  return {
    answersMonths: retentionMonths(env, "RETENTION_ANSWERS_MONTHS", DEFAULT_ANSWERS_MONTHS),
    contactMonths: retentionMonths(env, "RETENTION_CONTACT_MONTHS", DEFAULT_CONTACT_MONTHS),
  };
}

function retentionMonths(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const value = envInt(env, name, fallback);
  if (value < 1 || value > MAX_RETENTION_MONTHS) return fallback;
  return value;
}

const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

const DEFAULT_DATA_DIR = "./receiver-data";

export function scheduleRetentionPurge(
  db: DatabaseSync,
  now: () => Date,
  schedule: (fn: () => void, ms: number) => void,
  env: NodeJS.ProcessEnv,
): void {
  const run = (): void => {
    purge(db, now(), purgeOptionsFromEnv(env));
  };
  run();
  schedule(run, PURGE_INTERVAL_MS);
}

export function runPurgeOnce(
  now: Date = new Date(),
  env: NodeJS.ProcessEnv = process.env,
): PurgeCounts {
  const dataDir = envText(env, "DATA_DIR", DEFAULT_DATA_DIR);
  mkdirSync(dataDir, { recursive: true });
  const db = openDb(join(dataDir, "answers.sqlite"));
  try {
    return purge(db, now, purgeOptionsFromEnv(env));
  } finally {
    db.close();
  }
}
