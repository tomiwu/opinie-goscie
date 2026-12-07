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

// An older in-flight send can fail after a newer copy is stored. Keep the newer copy.
let sendSeq = 0;
const queuedSeq = new WeakMap<StorageLike, Map<string, number>>();

function nextSeq(): number {
  sendSeq += 1;
  return sendSeq;
}

function seqs(storage: StorageLike): Map<string, number> {
  const found = queuedSeq.get(storage);
  if (found !== undefined) return found;
  const created = new Map<string, number>();
  queuedSeq.set(storage, created);
  return created;
}

function isOlder(storage: StorageLike, id: string, seq: number): boolean {
  const prior = seqs(storage).get(id);
  return prior !== undefined && prior > seq;
}

function remember(storage: StorageLike, id: string, seq: number): void {
  seqs(storage).set(id, seq);
}

function appendAnswer(storage: StorageLike, key: string, answer: Answer): void {
  writeAnswers(storage, key, upsert(readAnswers(storage, key), answer));
}

function withoutId(answers: Answer[], id: string): Answer[] {
  return answers.filter((item) => item.id !== id);
}

function upsert(answers: Answer[], answer: Answer): Answer[] {
  const next = withoutId(answers, answer.id);
  next.push(answer);
  return next;
}

function enqueueAnswer(storage: StorageLike, answer: Answer, seq: number): void {
  if (isOlder(storage, answer.id, seq)) return;
  const next = upsert(readAnswers(storage, QUEUE_KEY), answer);
  const start = Math.max(0, next.length - MAX_QUEUE);
  writeAnswers(storage, QUEUE_KEY, next.slice(start));
  remember(storage, answer.id, seq);
}

function dropQueuedUpTo(storage: StorageLike, id: string, seq: number): void {
  if (isOlder(storage, id, seq)) return;
  remember(storage, id, seq);
  const current = readAnswers(storage, QUEUE_KEY);
  if (!current.some((item) => item.id === id)) return;
  writeAnswers(storage, QUEUE_KEY, withoutId(current, id));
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
  const seq = nextSeq();
  if (await postAnswer(deps, answer)) {
    dropQueuedUpTo(deps.storage, answer.id, seq);
    return { mode: "sent" };
  }
  enqueueAnswer(deps.storage, answer, seq);
  return { mode: "queued" };
}

export async function flushQueue(deps: SendDeps): Promise<void> {
  if (deps.endpoint === "") return;
  const pending = readAnswers(deps.storage, QUEUE_KEY);
  for (const answer of pending) {
    await flushOne(deps, answer);
  }
}

async function flushOne(deps: SendDeps, answer: Answer): Promise<void> {
  const seq = seqs(deps.storage).get(answer.id) ?? 0;
  if (await postAnswer(deps, answer)) dropQueuedUpTo(deps.storage, answer.id, seq);
}
