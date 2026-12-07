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
    categoryScores: {},
    details: "",
    room: "101",
    contact: "",
    contactConsent: false,
    publicChoice: null,
    ...overrides,
  };
}

function queueId(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

function fakeStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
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
  timeoutMs?: number,
): SendDeps {
  if (timeoutMs === undefined) return { fetch: fetchImpl, storage, endpoint };
  return { fetch: fetchImpl, storage, endpoint, timeoutMs };
}

function readJson(storage: StorageLike, key: string): unknown[] {
  const raw = storage.getItem(key);
  if (!raw) return [];
  return JSON.parse(raw) as unknown[];
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("sendAnswer", () => {
  it("stores answers in test mode when the endpoint is empty", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn();
    const first = sampleAnswer();
    const second = sampleAnswer({ id: OTHER_ID, room: "102" });

    const firstResult = await sendAnswer(first, deps(storage, fetchMock, ""));
    const secondResult = await sendAnswer(second, deps(storage, fetchMock, ""));

    expect(firstResult).toEqual({ mode: "test" });
    expect(secondResult).toEqual({ mode: "test" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(readJson(storage, "og-test-answers")).toEqual([first, second]);
    expect(storage.getItem("og-queue")).toBeNull();
  });

  it("keeps the newest test-mode answer for the same id", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn();
    const first = sampleAnswer({ contact: "" });
    const second = sampleAnswer({ contact: "test@example.com", contactConsent: true });
    await sendAnswer(first, deps(storage, fetchMock, ""));
    await sendAnswer(second, deps(storage, fetchMock, ""));
    expect(readJson(storage, "og-test-answers")).toEqual([second]);
  });

  it("returns test mode when storage throws", async () => {
    const storage = fakeStorage();
    const keys: string[] = [];
    storage.getItem = () => {
      throw new Error("blocked");
    };
    storage.setItem = (key: string) => {
      keys.push(key);
      throw new Error("quota");
    };
    const fetchMock = vi.fn();

    const result = await sendAnswer(sampleAnswer(), deps(storage, fetchMock, ""));

    expect(result).toEqual({ mode: "test" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(keys).toEqual(["og-test-answers"]);
  });

  it("calls fetch with the global object as this", async () => {
    const storage = fakeStorage();
    const fetchImpl = function (
      this: unknown,
      input: string | URL | Request,
      init?: RequestInit,
    ): Promise<Response> {
      if (this !== globalThis) throw new TypeError("Illegal invocation");
      expect(String(input)).toBe("https://example.invalid/api/answers");
      expect(init?.method).toBe("POST");
      return Promise.resolve(new Response("", { status: 200 }));
    };

    const result = await sendAnswer(sampleAnswer(), deps(storage, fetchImpl));

    expect(result).toEqual({ mode: "sent" });
    expect(storage.getItem("og-queue")).toBeNull();
  });

  it("returns sent on a 2xx response", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 201 }));
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "sent" });
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://example.invalid/api/answers");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(init.body).toBe(JSON.stringify(answer));
    expect(init.signal).toBeInstanceOf(AbortSignal);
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
    const timeout = vi.spyOn(AbortSignal, "timeout");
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
    expect(timeout).toHaveBeenCalledWith(50);
    expect(readJson(storage, "og-queue")).toEqual([answer]);
  });

  it("returns queued when storage throws", async () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error("quota");
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));

    await expect(sendAnswer(sampleAnswer(), deps(storage, fetchMock))).resolves.toEqual({
      mode: "queued",
    });
  });

  it("keeps one queued answer for the same id", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    const other = sampleAnswer({ id: OTHER_ID });
    storage.setItem("og-queue", JSON.stringify([other]));

    await sendAnswer(sampleAnswer({ details: "first" }), deps(storage, fetchMock));
    await sendAnswer(sampleAnswer({ details: "second" }), deps(storage, fetchMock));

    expect(readJson(storage, "og-queue")).toEqual([other, sampleAnswer({ details: "second" })]);
  });

  it("drops queue entries that are not answers", async () => {
    const storage = fakeStorage();
    const kept = sampleAnswer({ id: OTHER_ID });
    storage.setItem("og-queue", JSON.stringify([null, 1, "x", [], kept]));
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "queued" });
    expect(readJson(storage, "og-queue")).toEqual([kept, answer]);
  });

  it.each(["{", "null", "{}"])("queues the answer when the stored queue is %j", async (raw) => {
    const storage = fakeStorage();
    storage.setItem("og-queue", raw);
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    const answer = sampleAnswer();

    const result = await sendAnswer(answer, deps(storage, fetchMock));

    expect(result).toEqual({ mode: "queued" });
    expect(readJson(storage, "og-queue")).toEqual([answer]);
  });

  it("drops the oldest queued answer when the queue exceeds 20 items", async () => {
    const storage = fakeStorage();
    const existing: Answer[] = [];
    for (let i = 0; i < 20; i++) existing.push(sampleAnswer({ id: queueId(i) }));
    storage.setItem("og-queue", JSON.stringify(existing));
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));

    await sendAnswer(sampleAnswer({ id: OTHER_ID }), deps(storage, fetchMock));

    const queue = readJson(storage, "og-queue") as Answer[];
    expect(queue).toHaveLength(20);
    expect(queue[0]?.id).toBe(existing[1]?.id);
    expect(queue[19]?.id).toBe(OTHER_ID);
  });

  it("does not drop a different answer when the same id is queued again", async () => {
    const storage = fakeStorage();
    const existing: Answer[] = [];
    for (let i = 0; i < 20; i++) existing.push(sampleAnswer({ id: queueId(i) }));
    storage.setItem("og-queue", JSON.stringify(existing));
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    const updated = sampleAnswer({ id: existing[19]?.id, details: "updated" });

    await sendAnswer(updated, deps(storage, fetchMock));

    const queue = readJson(storage, "og-queue") as Answer[];
    expect(queue).toHaveLength(20);
    expect(queue[0]?.id).toBe(existing[0]?.id);
    expect(queue[19]).toEqual(updated);
  });

  it("keeps the newer queued answer when an older send fails later", async () => {
    const storage = fakeStorage();
    let releaseEarly: (response: Response) => void = () => {};
    const earlyGate = new Promise<Response>((resolve) => {
      releaseEarly = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => earlyGate)
      .mockResolvedValueOnce(new Response("", { status: 500 }));
    const newer = sampleAnswer({ contact: "test@example.com", contactConsent: true });
    const earlySend = sendAnswer(sampleAnswer({ contact: "" }), deps(storage, fetchMock));
    await sendAnswer(newer, deps(storage, fetchMock));
    releaseEarly(new Response("", { status: 500 }));
    await earlySend;
    expect(readJson(storage, "og-queue")).toEqual([newer]);
  });

  it("does not queue an older copy after a newer send succeeds", async () => {
    const storage = fakeStorage();
    let releaseEarly: (response: Response) => void = () => {};
    const earlyGate = new Promise<Response>((resolve) => {
      releaseEarly = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => earlyGate)
      .mockResolvedValueOnce(new Response("", { status: 201 }));
    const earlySend = sendAnswer(sampleAnswer({ contact: "" }), deps(storage, fetchMock));
    await sendAnswer(
      sampleAnswer({ contact: "test@example.com", contactConsent: true }),
      deps(storage, fetchMock),
    );
    releaseEarly(new Response("", { status: 500 }));
    await earlySend;
    expect(storage.getItem("og-queue")).toBeNull();
  });
});

describe("flushQueue", () => {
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

  it("keeps an answer that is queued while flush sends", async () => {
    const storage = fakeStorage();
    const older = sampleAnswer({ id: VALID_ID });
    const newer = sampleAnswer({ id: OTHER_ID, room: "102" });
    storage.setItem("og-queue", JSON.stringify([older]));
    const failedFetch = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    const fetchMock = vi.fn(async () => {
      await sendAnswer(newer, deps(storage, failedFetch));
      return new Response("", { status: 200 });
    });

    await flushQueue(deps(storage, fetchMock));

    expect(readJson(storage, "og-queue")).toEqual([newer]);
  });

  it("keeps a newer copy queued while an older flush send succeeds", async () => {
    const storage = fakeStorage();
    const older = sampleAnswer({ contact: "" });
    const newer = sampleAnswer({ contact: "test@example.com", contactConsent: true });
    const fail = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    await sendAnswer(older, deps(storage, fail));
    const fetchMock = vi.fn(async () => {
      await sendAnswer(newer, deps(storage, fail));
      return new Response("", { status: 200 });
    });
    await flushQueue(deps(storage, fetchMock));
    expect(readJson(storage, "og-queue")).toEqual([newer]);
  });

  it("does not send when the endpoint is empty", async () => {
    const storage = fakeStorage();
    const answer = sampleAnswer();
    storage.setItem("og-queue", JSON.stringify([answer]));
    const fetchMock = vi.fn();

    await flushQueue(deps(storage, fetchMock, ""));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(readJson(storage, "og-queue")).toEqual([answer]);
  });

  it("does nothing when the queue is empty", async () => {
    const storage = fakeStorage();
    const fetchMock = vi.fn();

    await flushQueue(deps(storage, fetchMock));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips entries that are not answers", async () => {
    const storage = fakeStorage();
    const answer = sampleAnswer();
    storage.setItem("og-queue", JSON.stringify([null, [], answer]));
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));

    await flushQueue(deps(storage, fetchMock));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.body).toBe(JSON.stringify(answer));
  });
});
