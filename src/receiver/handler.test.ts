import { describe, expect, it } from "vitest";
import type { Answer } from "../shared/answer.js";
import { AREAS } from "../shared/config.js";
import { findAnswer, insertAnswer, openDb } from "./db.js";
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
    categoryScores: {},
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
  it("stores categoryScores and exposes them on the dashboard and CSV", () => {
    const deps = depsWithDashboard(NOW);
    const answer = validAnswer({
      categoryScores: { room: 4, restaurant: 2 },
      categories: [],
    });
    expect(post(JSON.stringify(answer), deps).status).toBe(201);
    expect(findAnswer(deps.db, VALID_ID)?.categoryScores).toEqual({
      room: 4,
      restaurant: 2,
    });

    const dash = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(dash.status).toBe(200);
    const html = dash.body ?? "";
    expect(html).toContain(areaCellsHtml({ room: 4, restaurant: 2 }));
    expect(html).toContain('<th class="area" scope="col">room</th>');

    const csvRes = handleRequest(
      { method: "GET", path: "/api/answers.csv", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    const csv = csvRes.body ?? "";
    const dataLine = csv.slice(1).split("\n")[1] ?? "";
    const cells = dataLine.split(";");
    expect(cells[2]).toBe("3");
    expect(cells[3 + AREAS.indexOf("room")]).toBe("4");
    expect(cells[3 + AREAS.indexOf("cleanliness")]).toBe("");
    expect(cells[3 + AREAS.indexOf("restaurant")]).toBe("2");
    expect(cells[3 + AREAS.indexOf("spa")]).toBe("");
  });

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

  it("replies 200 updated when public choice arrives later", () => {
    const deps = baseDeps(NOW);
    expect(post(JSON.stringify(validAnswer({ details: "first stay" })), deps).status).toBe(201);
    const res = post(
      JSON.stringify(validAnswer({ details: "second stay", publicChoice: "google" })),
      deps,
    );
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body ?? "{}")).toEqual({ status: "updated" });
    expect(findAnswer(deps.db, VALID_ID)?.details).toBe("first stay");
    expect(findAnswer(deps.db, VALID_ID)?.publicChoice).toBe("google");
  });

  it("replies 200 duplicate when updatable fields do not change", () => {
    const deps = baseDeps(NOW);
    const answer = validAnswer({ details: "first stay" });
    expect(post(JSON.stringify(answer), deps).status).toBe(201);
    const res = post(JSON.stringify({ ...answer, details: "ignored" }), deps);
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body ?? "{}")).toEqual({ status: "duplicate" });
  });

  it("rejects contact without consent on a second post and keeps the row", () => {
    const deps = baseDeps(NOW);
    expect(post(JSON.stringify(validAnswer({ details: "kept" })), deps).status).toBe(201);
    const res = post(
      JSON.stringify(validAnswer({ contact: "test@example.com", contactConsent: false })),
      deps,
    );
    expect(res.status).toBe(400);
    expect(findAnswer(deps.db, VALID_ID)?.contact).toBe("");
    expect(findAnswer(deps.db, VALID_ID)?.contactConsent).toBe(false);
    expect(findAnswer(deps.db, VALID_ID)?.details).toBe("kept");
  });

  it("does not count a resend of an existing id toward the rate limit", () => {
    const deps = baseDeps(NOW, 1);
    expect(post(JSON.stringify(validAnswer({ id: idFor(1) })), deps).status).toBe(201);
    expect(
      post(JSON.stringify(validAnswer({ id: idFor(1), publicChoice: "google" })), deps).status,
    ).toBe(200);
    expect(post(JSON.stringify(validAnswer({ id: idFor(2) })), deps).status).toBe(429);
    expect(
      post(JSON.stringify(validAnswer({ id: idFor(1), publicChoice: "facebook" })), deps).status,
    ).toBe(200);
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

function areaCellsHtml(scores: Answer["categoryScores"]): string {
  return AREAS.map((id) => `<td class="area">${scores[id] ?? ""}</td>`).join("");
}

function depsWithDashboard(now: Date, token?: string): HandlerDeps {
  const deps = baseDeps(now);
  return { ...deps, dashboardToken: token };
}

function seedAnswer(deps: HandlerDeps, overrides: Partial<Answer> = {}, receivedAt?: string): void {
  const answer = validAnswer(overrides);
  const at = receivedAt ?? nowIso(deps);
  insertAnswer(deps.db, answer, at);
}

function nowIso(deps: HandlerDeps): string {
  return deps.clock().toISOString();
}

describe("GET /dashboard and GET /api/answers.csv", () => {
  it("escapes area score text in the dashboard", () => {
    const deps = depsWithDashboard(NOW);
    seedAnswer(deps);
    deps.db
      .prepare("UPDATE answers SET category_scores = ? WHERE id = ?")
      .run(JSON.stringify({ room: `<img src=x onerror="alert(1)">` }), VALID_ID);
    const res = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(200);
    expect(res.body).not.toContain("<img");
    expect(res.body).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("renders HTML with escaped text and star counts", () => {
    const deps = depsWithDashboard(NOW);
    seedAnswer(deps, { details: '<img onerror="x">' });
    const res = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.body).toContain("&lt;img");
    expect(res.body).not.toContain("<img onerror");
    expect(res.body).toContain("var(--paper)");
    expect(res.body).toContain("Fraunces");
    expect(res.body).toContain('lang="en"');
    expect(res.body).toMatch(/5[\s\S]*4[\s\S]*3[\s\S]*2[\s\S]*1/);
  });

  it("orders answers newest first and filters by stars and place", () => {
    const deps = depsWithDashboard(NOW);
    seedAnswer(
      deps,
      { id: idFor(1), place: "reception", stars: 2, details: "older-recep" },
      "2026-01-10T10:00:00.000Z",
    );
    seedAnswer(
      deps,
      { id: idFor(2), place: "restaurant", stars: 3, details: "rest-only" },
      "2026-01-12T10:00:00.000Z",
    );
    seedAnswer(
      deps,
      { id: idFor(3), place: "reception", stars: 1, details: "newer-recep" },
      "2026-01-14T10:00:00.000Z",
    );
    const res = handleRequest(
      {
        method: "GET",
        path: "/dashboard?stars=low&place=reception",
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    const body = res.body ?? "";
    expect(body.indexOf("newer-recep")).toBeLessThan(body.indexOf("older-recep"));
    expect(body).not.toContain("rest-only");
    expect(body).toContain('href="/api/answers.csv?stars=low&amp;place=reception"');
  });

  it("exports CSV with BOM and semicolon separator", () => {
    const deps = depsWithDashboard(NOW);
    seedAnswer(deps, { stars: 4, lang: "de" });
    const res = handleRequest(
      { method: "GET", path: "/api/answers.csv", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    const csv = res.body ?? "";
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(";");
    expect(csv).toContain("de");
  });

  it("returns 401 when DASHBOARD_TOKEN is set and the request has no token", () => {
    const deps = depsWithDashboard(NOW, "secret");
    const res = handleRequest(
      { method: "GET", path: "/dashboard", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(401);
  });

  it("allows dashboard access with a bearer token", () => {
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(deps);
    const res = handleRequest(
      {
        method: "GET",
        path: "/dashboard",
        headers: { authorization: "Bearer secret" },
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    expect(res.body).not.toContain("secret");
  });

  it("keeps a matching query token in the filter form", () => {
    const token = `a&b"<`;
    const deps = depsWithDashboard(NOW, token);
    const res = handleRequest(
      {
        method: "GET",
        path: `/dashboard?token=${encodeURIComponent(token)}`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    expect(res.body).toContain('name="token" value="a&amp;b&quot;&lt;"');
  });

  it("returns 401 for CSV when the token is missing and hides rows", () => {
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(deps, { details: "hidden-row" });
    const res = handleRequest(
      { method: "GET", path: "/api/answers.csv", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(401);
    expect(res.body).not.toContain("hidden-row");
  });

  it("exports CSV for a matching query token and the same filters", () => {
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(
      deps,
      { id: idFor(1), place: "reception", details: "keep-me", stars: 2 },
      "2026-01-10T10:00:00.000Z",
    );
    seedAnswer(
      deps,
      { id: idFor(2), place: "restaurant", details: "drop-me", stars: 2 },
      "2026-01-11T10:00:00.000Z",
    );
    const res = handleRequest(
      {
        method: "GET",
        path: "/api/answers.csv?token=secret&place=reception",
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    const csv = res.body ?? "";
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("keep-me");
    expect(csv).not.toContain("drop-me");
  });
});

describe("POST /api/answers/:id/delete", () => {
  it("deletes one answer and redirects to the dashboard", () => {
    const deps = depsWithDashboard(NOW);
    seedAnswer(deps, { id: idFor(5), details: "remove-me" });
    const id = idFor(5);
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${id}/delete`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(303);
    expect(res.headers["location"]).toBe("/dashboard");
    expect(findAnswer(deps.db, id)).toBeNull();
  });

  it("returns 401 when DASHBOARD_TOKEN is set and the request has no token", () => {
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(deps, { id: idFor(6) });
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${idFor(6)}/delete`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(401);
    expect(findAnswer(deps.db, idFor(6))).not.toBeNull();
  });

  it("allows delete with a bearer token", () => {
    const deps = depsWithDashboard(NOW, "secret");
    const id = idFor(7);
    seedAnswer(deps, { id });
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${id}/delete`,
        headers: { authorization: "Bearer secret" },
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(303);
    expect(res.headers["location"]).toBe("/dashboard");
    expect(findAnswer(deps.db, id)).toBeNull();
  });

  it("returns 401 for a wrong query token and keeps the answer", () => {
    const deps = depsWithDashboard(NOW, "secret");
    const id = idFor(12);
    seedAnswer(deps, { id });
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${id}/delete?token=wrong`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(401);
    expect(findAnswer(deps.db, id)).not.toBeNull();
  });

  it("deletes with the query token and returns to the same filters", () => {
    const deps = depsWithDashboard(NOW, "secret");
    const id = idFor(9);
    const query = "token=secret&stars=low&place=reception&from=2026-01-01&to=2026-01-15";
    seedAnswer(deps, { id, details: "remove-me" });
    seedAnswer(deps, { id: idFor(10), details: "keep-me" });
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${id}/delete?${query}`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(303);
    expect(res.headers["location"]).toBe(`/dashboard?${query}`);
    expect(findAnswer(deps.db, id)).toBeNull();
    expect(findAnswer(deps.db, idFor(10))?.details).toBe("keep-me");
  });

  it("returns 404 when the id is unknown", () => {
    const deps = depsWithDashboard(NOW, "secret");
    const res = handleRequest(
      {
        method: "POST",
        path: `/api/answers/${idFor(11)}/delete?token=secret`,
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(404);
    expect(res.body).toBe("Not found");
  });

  it("shows a Delete button on the dashboard for each row", () => {
    const id = idFor(8);
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(deps, { id });
    const res = handleRequest(
      {
        method: "GET",
        path: "/dashboard?token=secret",
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    const body = res.body ?? "";
    expect(body).toContain("Delete</button>");
    expect(body).toContain(`/api/answers/${id}/delete?token=secret`);
  });

  it("keeps dashboard filters on the Delete action", () => {
    const id = idFor(13);
    const deps = depsWithDashboard(NOW, "secret");
    seedAnswer(deps, { id });
    const res = handleRequest(
      {
        method: "GET",
        path: "/dashboard?token=secret&stars=low&place=reception&from=2026-01-01&to=2026-01-15",
        headers: {},
        clientIp: "127.0.0.1",
      },
      deps,
    );
    expect(res.status).toBe(200);
    const query =
      "token=secret&amp;stars=low&amp;place=reception&amp;from=2026-01-01&amp;to=2026-01-15";
    expect(res.body).toContain(`/api/answers/${id}/delete?${query}`);
  });
});

describe("handleRequest other routes", () => {
  it("replies 404 for unknown paths", () => {
    const deps = baseDeps(NOW);
    const res = handleRequest(
      { method: "GET", path: "/unknown", headers: {}, clientIp: "127.0.0.1" },
      deps,
    );
    expect(res.status).toBe(404);
  });
});
