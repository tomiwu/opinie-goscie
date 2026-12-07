import type { Answer } from "../shared/answer";

export const TEST_ANSWERS_KEY = "og-test-answers";
export const QUEUE_KEY = "og-queue";
const MAX_QUEUE = 20;
const TIMEOUT_MS = 10_000;

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type SendDeps = {
  fetch: typeof fetch;
  storage: StorageLike;
  endpoint: string;
  timeoutMs?: number;
};

export type SendResult = { mode: "test" } | { mode: "sent" } | { mode: "queued" };

function isStoredAnswer(value: unknown): value is Answer {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAnswers(storage: StorageLike, key: string): Answer[] {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredAnswer);
  } catch {
    return [];
  }
}

function writeAnswers(storage: StorageLike, key: string, answers: Answer[]): void {
  try {
    storage.setItem(key, JSON.stringify(answers));
  } catch {
    // A storage error must not reach the guest.
  }
}

function appendAnswer(storage: StorageLike, key: string, answer: Answer): void {
  const next = withoutId(readAnswers(storage, key), answer.id);
  next.push(answer);
  writeAnswers(storage, key, next);
}

function withoutId(answers: Answer[], id: string): Answer[] {
  return answers.filter((item) => item.id !== id);
}

function enqueueAnswer(storage: StorageLike, answer: Answer): void {
  const next = withoutId(readAnswers(storage, QUEUE_KEY), answer.id);
  next.push(answer);
  const start = Math.max(0, next.length - MAX_QUEUE);
  writeAnswers(storage, QUEUE_KEY, next.slice(start));
}

function dropQueued(storage: StorageLike, id: string): void {
  writeAnswers(storage, QUEUE_KEY, withoutId(readAnswers(storage, QUEUE_KEY), id));
}

async function postAnswer(deps: SendDeps, answer: Answer): Promise<boolean> {
  try {
    // Browser fetch throws when `this` is not the global object.
    const response = await deps.fetch.call(globalThis, deps.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answer),
      signal: AbortSignal.timeout(deps.timeoutMs ?? TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function sendAnswer(answer: Answer, deps: SendDeps): Promise<SendResult> {
  if (deps.endpoint === "") {
    appendAnswer(deps.storage, TEST_ANSWERS_KEY, answer);
    return { mode: "test" };
  }
  if (await postAnswer(deps, answer)) return { mode: "sent" };
  enqueueAnswer(deps.storage, answer);
  return { mode: "queued" };
}

export async function flushQueue(deps: SendDeps): Promise<void> {
  if (deps.endpoint === "") return;
  const pending = readAnswers(deps.storage, QUEUE_KEY);
  for (const answer of pending) {
    if (await postAnswer(deps, answer)) dropQueued(deps.storage, answer.id);
  }
}
