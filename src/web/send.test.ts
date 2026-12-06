import { afterEach, describe, expect, it, vi } from "vitest";
import type { Answer } from "../shared/answer";
import { flushQueue, sendAnswer, type SendDeps, type StorageLike } from "./send";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const OTHER_ID = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

function sampleAnswer(overrides: Partial<Answer> = {}): Answer {
  return {
    id: VALID_ID,
    createdAt: "2026-01-15T10:00:00.000Z",
    place: "reception",
    lang: "en",
    stars: 3,
    categories: ["room"],
    details: "",
    room: "101",
    contact: "",
    contactConsent: false,
    publicChoice: null,
    ...overrides,
  };
}

function fakeStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

function deps(
  storage: StorageLike,
  fetchImpl: SendDeps["fetch"],
  endpoint = "https://example.invalid/api/answers",
  timeoutMs = 10_000,
): SendDeps {
  return { fetch: fetchImpl, storage, endpoint, timeoutMs };
}

function readJson(storage: StorageLike, key: string): unknown[] {
  const raw = storage.getItem(key);
  if (!raw) return [];
  return JSON.parse(raw) as unknown[];
}

describe("sendAnswer", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stores answers in test mode when the endpoint is empty", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn();
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock, ""));

    expect(result).toEqual({ mode: "test" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(readJson(storage, "og-test-answers")).toEqual([answer]);
    expect(storage.getItem("og-queue")).toBeNull();
  });

  it("returns sent on a 2xx response", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 201 }));
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "sent" });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://example.invalid/api/answers");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(init.body).toBe(JSON.stringify(answer));
    expect(storage.getItem("og-queue")).toBeNull();
  });

  it("queues the answer on HTTP 500", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockResolvedValue(new Response("fail", { status: 500 }));
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "queued" });
    expect(readJson(storage, "og-queue")).toEqual([answer]);
  });

  it("queues the answer on a network error", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network"));
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "queued" });
    expect(readJson(storage, "og-queue")).toEqual([answer]);
  });

  it("queues the answer when the request times out", async () => {
    vi.useFakeTimers();
    const storage = fakeStorage();
    const fetchMock = vi.fn((...args: Parameters<typeof fetch>) => {
      const init = args[1];
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    }) as SendDeps["fetch"];
    const answer = sampleAnswer();
    const pending = sendAnswer(answer, deps(storage, fetchMock, "https://example.invalid", 50));

    await vi.advanceTimersByTimeAsync(60);
    const result = await pending;

    expect(result).toEqual({ mode: "queued" });
    expect(readJson(storage, "og-queue")).toEqual([answer]);
    vi.useRealTimers();
  });

  it("never throws to the caller", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockImplementation(() => {
      throw new Error("boom");
    });
    await expect(sendAnswer(sampleAnswer(), deps(storage, fetchMock))).resolves.toEqual({
      mode: "queued",
    });
  });

  it("drops the oldest queued answer when the queue exceeds 20 items", async () => {
    const storage = fakeStorage();
    const existing: Answer[] = [];
    for (let i = 0; i < 20; i++) {
      existing.push(sampleAnswer({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` }));
    }
    storage.setItem("og-queue", JSON.stringify(existing));
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));

    await sendAnswer(sampleAnswer({ id: OTHER_ID }), deps(storage, fetchMock));

    const queue = readJson(storage, "og-queue") as Answer[];
    expect(queue).toHaveLength(20);
    expect(queue[0]?.id).toBe(existing[1]?.id);
    expect(queue[19]?.id).toBe(OTHER_ID);
  });
});

describe("flushQueue", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends queued answers and removes those that succeed", async () => {
    const storage = fakeStorage();
    const first = sampleAnswer({ id: VALID_ID });
    const second = sampleAnswer({ id: OTHER_ID });
    storage.setItem("og-queue", JSON.stringify([first, second]));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 200 }))
      .mockResolvedValueOnce(new Response("", { status: 502 }));

    await flushQueue(deps(storage, fetchMock));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const queue = readJson(storage, "og-queue") as Answer[];
    expect(queue).toEqual([second]);
  });

  it("does nothing when the queue is empty", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn();

    await flushQueue(deps(storage, fetchMock));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
