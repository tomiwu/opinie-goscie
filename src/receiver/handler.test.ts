import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { openDb, storeAnswer } from "./db.js";
import { handleRequest, type HandlerDeps, type HandlerRequest } from "./handler.js";
import { createRateLimiter } from "./rateLimit.js";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO = "2026-01-15T10:00:00.000Z";
const ALLOWED = "https://pages.example.com";

function validAnswer(overrides: Partial<Answer> = {}): Answer {
  return {
    id: VALID_ID,
    createdAt: VALID_ISO,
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

function baseDeps(now: Date): HandlerDeps {
  const db = openDb(":memory:");
  return {
    db,
    clock: () => now,
    config: {
      allowedOrigin: ALLOWED,
      rateLimitPerHour: 10,
      bodyLimitBytes: 8 * 1024,
    },
    rateLimiter: createRateLimiter(),
  };
}

function post(
  body: string,
  deps: HandlerDeps,
  headers: Record<string, string> = {},
  ip = "203.0.113.1",
): ReturnType<typeof handleRequest> {
  const req: HandlerRequest = {
    method: "POST",
    path: "/api/answers",
    headers: { "content-type": "application/json", ...headers },
    body,
    clientIp: ip,
  };
  return handleRequest(req, deps);
}

describe("handleRequest POST /api/answers", () => {
  it("stores a valid answer and replies 201", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = post(JSON.stringify(validAnswer()), deps);
    expect(res.status).toBe(201);
    expect(storeAnswer(deps.db, VALID_ID)).not.toBeNull();
  });

  it("replies 400 for invalid JSON", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    expect(post("{", deps).status).toBe(400);
  });

  it("replies 400 for schema errors", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = post(JSON.stringify({ ...validAnswer(), stars: 9 }), deps);
    expect(res.status).toBe(400);
  });

  it("replies 413 when the body exceeds 8 KB", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const huge = JSON.stringify(validAnswer({ details: "x".repeat(9000) }));
    expect(post(huge, deps).status).toBe(413);
  });

  it("replies 204 and does not store when the honeypot is filled", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = post(JSON.stringify({ ...validAnswer(), website: "spam" }), deps);
    expect(res.status).toBe(204);
    expect(storeAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 429 after the hourly rate limit", () => {
    const start = new Date("2026-01-15T12:00:00.000Z");
    let tick = start.getTime();
    const deps: HandlerDeps = {
      ...baseDeps(start),
      clock: () => new Date(tick),
      config: { ...baseDeps(start).config, rateLimitPerHour: 2 },
    };
    const body = (id: string) => JSON.stringify(validAnswer({ id }));
    expect(post(body("11111111-1111-4111-8111-111111111111"), deps).status).toBe(201);
    expect(post(body("22222222-2222-4222-8222-222222222222"), deps).status).toBe(201);
    expect(post(body("33333333-3333-4333-8333-333333333333"), deps).status).toBe(429);
    tick += 60 * 60 * 1000 + 1;
    expect(post(body("44444444-4444-4444-8444-444444444444"), deps).status).toBe(201);
  });

  it("replies 200 for a duplicate id", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const body = JSON.stringify(validAnswer());
    expect(post(body, deps).status).toBe(201);
    expect(post(body, deps).status).toBe(200);
  });
});

describe("handleRequest CORS", () => {
  it("adds CORS headers for the allowed origin", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = post(JSON.stringify(validAnswer()), deps, { origin: ALLOWED });
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED);
  });

  it("omits allow-origin for a disallowed origin", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = post(JSON.stringify(validAnswer()), deps, { origin: "https://evil.example" });
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("handles OPTIONS preflight for the allowed origin", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = handleRequest(
      {
        method: "OPTIONS",
        path: "/api/answers",
        headers: {
          origin: ALLOWED,
          "access-control-request-method": "POST",
        },
        clientIp: "203.0.113.1",
      },
      deps,
    );
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED);
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
  });
});

describe("handleRequest other routes", () => {
  it("replies 404 for unknown paths", () => {
    const deps = baseDeps(new Date("2026-01-15T12:00:00.000Z"));
    const res = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(404);
  });
});
