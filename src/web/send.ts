import type { Answer } from "../shared/answer";

export const TEST_ANSWERS_KEY = "og-test-answers";
export const QUEUE_KEY = "og-queue";
const MAX_QUEUE = 20;
const DEFAULT_TIMEOUT_MS = 10_000;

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

function readAnswers(storage: StorageLike, key: string): Answer[] {
  const raw = storage.getItem(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Answer[];
  } catch {
    return [];
  }
}

function writeAnswers(storage: StorageLike, key: string, answers: Answer[]): void {
  storage.setItem(key, JSON.stringify(answers));
}

function appendAnswer(storage: StorageLike, key: string, answer: Answer): void {
  const list = readAnswers(storage, key);
  list.push(answer);
  writeAnswers(storage, key, list);
}

function trimQueue(answers: Answer[]): Answer[] {
  if (answers.length <= MAX_QUEUE) return answers;
  return answers.slice(answers.length - MAX_QUEUE);
}

function enqueueAnswer(storage: StorageLike, answer: Answer): void {
  const without = readAnswers(storage, QUEUE_KEY).filter((item) => item.id !== answer.id);
  without.push(answer);
  writeAnswers(storage, QUEUE_KEY, trimQueue(without));
}

function timeoutMs(deps: SendDeps): number {
  return deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
}

async function postAnswer(deps: SendDeps, answer: Answer): Promise<boolean> {
  const signal = AbortSignal.timeout(timeoutMs(deps));
  try {
    const response = await deps.fetch(deps.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answer),
      signal,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function sendAnswer(answer: Answer, deps: SendDeps): Promise<SendResult> {
  try {
    if (deps.endpoint.length === 0) {
      appendAnswer(deps.storage, TEST_ANSWERS_KEY, answer);
      return { mode: "test" };
    }
    const ok = await postAnswer(deps, answer);
    if (ok) return { mode: "sent" };
    enqueueAnswer(deps.storage, answer);
    return { mode: "queued" };
  } catch {
    enqueueAnswer(deps.storage, answer);
    return { mode: "queued" };
  }
}

export async function flushQueue(deps: SendDeps): Promise<void> {
  if (deps.endpoint.length === 0) return;

  const pending = readAnswers(deps.storage, QUEUE_KEY);
  if (pending.length === 0) return;

  const stillQueued: Answer[] = [];
  for (const answer of pending) {
    const ok = await postAnswer(deps, answer);
    if (!ok) stillQueued.push(answer);
  }
  writeAnswers(deps.storage, QUEUE_KEY, stillQueued);
}
