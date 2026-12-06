import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { findAnswer, openDb } from "./db.js";
import {
  BODY_LIMIT_BYTES,
  handleRequest,
  type HandlerDeps,
  type HandlerRequest,
} from "./handler.js";
import { createRateLimiter } from "./rateLimit.js";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";
const VALID_ISO = "2026-01-15T10:00:00.000Z";
const ALLOWED = "https://pages.example.com";
const NOW = new Date("2026-01-15T12:00:00.000Z");

function idFor(n: number): string {
  return `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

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

function baseDeps(now: Date, rateLimitPerHour = 10): HandlerDeps {
  return {
    db: openDb(":memory:"),
    clock: () => now,
    config: {
      allowedOrigin: ALLOWED,
      rateLimitPerHour,
      bodyLimitBytes: BODY_LIMIT_BYTES,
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

function storedRow(deps: HandlerDeps, id: string): Record<string, unknown> | undefined {
  return deps.db
    .prepare(
      `SELECT categories, received_at, contact_consent, public_choice
       FROM answers WHERE id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
}

describe("handleRequest POST /api/answers", () => {
  it("stores a valid answer and replies 201", () => {
    const deps = baseDeps(NOW);
    const answer = validAnswer({
      contact: "test@example.com",
      contactConsent: true,
      publicChoice: "google",
      details: "Quiet room",
    });
    const res = post(JSON.stringify(answer), deps);
    expect(res.status).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(findAnswer(deps.db, VALID_ID)).toEqual(answer);
    const row = storedRow(deps, VALID_ID);
    expect(row?.["categories"]).toBe(JSON.stringify(["room"]));
    expect(row?.["received_at"]).toBe(NOW.toISOString());
    expect(row?.["contact_consent"]).toBe(1);
    expect(row?.["public_choice"]).toBe("google");
  });

  it("uses an 8 KB body limit", () => {
    expect(BODY_LIMIT_BYTES).toBe(8 * 1024);
  });

  it("replies 400 for invalid JSON and does not store", () => {
    const deps = baseDeps(NOW);
    expect(post("{", deps).status).toBe(400);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 400 for schema errors and does not store", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify({ ...validAnswer(), stars: 9 }), deps);
    expect(res.status).toBe(400);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 400 when a bad answer also fills the honeypot", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify({ ...validAnswer(), stars: 9, website: "spam" }), deps);
    expect(res.status).toBe(400);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 413 when the body exceeds 8 KB", () => {
    const deps = baseDeps(NOW);
    const huge = JSON.stringify(validAnswer({ details: "x".repeat(9000) }));
    expect(post(huge, deps).status).toBe(413);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("accepts a body at the size limit", () => {
    const deps = baseDeps(NOW);
    const body = JSON.stringify(validAnswer());
    deps.config.bodyLimitBytes = Buffer.byteLength(body);
    expect(post(body, deps).status).toBe(201);
  });

  it("counts UTF-8 bytes for the body limit", () => {
    const deps = baseDeps(NOW);
    const body = JSON.stringify(validAnswer({ details: "ą" }));
    expect(Buffer.byteLength(body)).toBeGreaterThan(body.length);
    deps.config.bodyLimitBytes = body.length;
    expect(post(body, deps).status).toBe(413);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 204 and does not store when the honeypot is filled", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify({ ...validAnswer(), website: "spam" }), deps);
    expect(res.status).toBe(204);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 204 when website is only spaces", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify({ ...validAnswer(), website: "   " }), deps);
    expect(res.status).toBe(204);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("replies 204 when website is not a string", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify({ ...validAnswer(), website: ["https://spam.example"] }), deps);
    expect(res.status).toBe(204);
    expect(findAnswer(deps.db, VALID_ID)).toBeNull();
  });

  it("stores an answer when website is empty or null", () => {
    const emptyDeps = baseDeps(NOW);
    expect(post(JSON.stringify({ ...validAnswer(), website: "" }), emptyDeps).status).toBe(201);
    expect(findAnswer(emptyDeps.db, VALID_ID)).toEqual(validAnswer());

    const nullDeps = baseDeps(NOW);
    expect(post(JSON.stringify({ ...validAnswer(), website: null }), nullDeps).status).toBe(201);
    expect(findAnswer(nullDeps.db, VALID_ID)).toEqual(validAnswer());
  });

  it("replies 429 after the hourly rate limit", () => {
    let tick = Date.parse("2026-01-15T12:00:00.000Z");
    const deps = baseDeps(new Date(tick), 2);
    deps.clock = () => new Date(tick);
    const send = (n: number) => post(JSON.stringify(validAnswer({ id: idFor(n) })), deps);
    expect(send(1).status).toBe(201);
    expect(send(2).status).toBe(201);
    expect(send(3).status).toBe(429);
    expect(findAnswer(deps.db, idFor(3))).toBeNull();
    tick += 60 * 60 * 1000 + 1;
    expect(send(4).status).toBe(201);
  });

  it("limits each client IP on its own", () => {
    const deps = baseDeps(NOW, 1);
    const send = (n: number, ip: string) =>
      post(JSON.stringify(validAnswer({ id: idFor(n) })), deps, {}, ip);
    expect(send(1, "203.0.113.1").status).toBe(201);
    expect(send(2, "203.0.113.1").status).toBe(429);
    expect(findAnswer(deps.db, idFor(2))).toBeNull();
    expect(send(3, "203.0.113.2").status).toBe(201);
  });

  it("does not count invalid bodies or a honeypot toward the rate limit", () => {
    const deps = baseDeps(NOW, 1);
    expect(post("{", deps).status).toBe(400);
    expect(post(JSON.stringify({ ...validAnswer(), website: "spam" }), deps).status).toBe(204);
    expect(post(JSON.stringify(validAnswer({ id: idFor(1) })), deps).status).toBe(201);
  });

  it("replies 200 for a duplicate id and keeps the first row", () => {
    const deps = baseDeps(NOW);
    expect(post(JSON.stringify(validAnswer({ details: "first stay" })), deps).status).toBe(201);
    expect(post(JSON.stringify(validAnswer({ details: "second stay" })), deps).status).toBe(200);
    expect(findAnswer(deps.db, VALID_ID)?.details).toBe("first stay");
  });
});

describe("handleRequest CORS", () => {
  it("adds CORS headers for the allowed origin", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify(validAnswer()), deps, { origin: ALLOWED });
    expect(res.status).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED);
  });

  it("omits allow-origin for a disallowed origin and still stores", () => {
    const deps = baseDeps(NOW);
    const res = post(JSON.stringify(validAnswer()), deps, { origin: "https://evil.example" });
    expect(res.status).toBe(201);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(findAnswer(deps.db, VALID_ID)).not.toBeNull();
  });

  it("handles OPTIONS preflight for the allowed origin", () => {
    const deps = baseDeps(NOW);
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
    expect(res.headers["access-control-allow-headers"]).toBe("Content-Type");
  });

  it("omits CORS headers for a foreign origin preflight", () => {
    const deps = baseDeps(NOW);
    const res = handleRequest(
      {
        method: "OPTIONS",
        path: "/api/answers",
        headers: { origin: "https://evil.example" },
        clientIp: "203.0.113.1",
      },
      deps,
    );
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    expect(res.headers["access-control-allow-methods"]).toBeUndefined();
  });
});

describe("handleRequest other routes", () => {
  it("replies 404 for unknown paths", () => {
    const deps = baseDeps(NOW);
    const res = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(404);
  });
});
