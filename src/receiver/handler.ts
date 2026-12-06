import { validateAnswer, type Answer } from "../shared/answer.js";
import { insertAnswer } from "./db.js";
import type { DatabaseSync } from "node:sqlite";
import type { RateLimiter } from "./rateLimit.js";
import { createRateLimiter } from "./rateLimit.js";

export type ReceiverConfig = {
  allowedOrigin: string;
  rateLimitPerHour: number;
  bodyLimitBytes: number;
};

export type HandlerDeps = {
  db: DatabaseSync;
  clock: () => Date;
  config: ReceiverConfig;
  rateLimiter: RateLimiter;
};

export type HandlerRequest = {
  method: string;
  path: string;
  headers: Record<string, string | undefined>;
  body?: string;
  clientIp: string;
};

export type HandlerResponse = {
  status: number;
  headers: Record<string, string>;
  body?: string;
};

const CORS_METHODS = "POST, OPTIONS";
const CORS_HEADERS = "Content-Type";

export function handleRequest(req: HandlerRequest, deps: HandlerDeps): HandlerResponse {
  if (req.path === "/api/answers") {
    if (req.method === "OPTIONS") return handleOptions(req, deps);
    if (req.method === "POST") return handlePost(req, deps);
  }
  return withCors(req, deps, { status: 404, headers: {}, body: "Not found" });
}

function header(req: HandlerRequest, name: string): string {
  const direct = req.headers[name];
  if (direct !== undefined) return direct;
  const lower = req.headers[name.toLowerCase()];
  return lower ?? "";
}

function withCors(req: HandlerRequest, deps: HandlerDeps, res: HandlerResponse): HandlerResponse {
  const origin = header(req, "origin");
  if (origin === "" || origin !== deps.config.allowedOrigin) return res;
  return {
    ...res,
    headers: {
      ...res.headers,
      "access-control-allow-origin": origin,
    },
  };
}

function handleOptions(req: HandlerRequest, deps: HandlerDeps): HandlerResponse {
  const origin = header(req, "origin");
  if (origin !== deps.config.allowedOrigin) {
    return { status: 204, headers: {} };
  }
  return {
    status: 204,
    headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": CORS_METHODS,
      "access-control-allow-headers": CORS_HEADERS,
    },
  };
}

function handlePost(req: HandlerRequest, deps: HandlerDeps): HandlerResponse {
  const rawBody = req.body ?? "";
  const prepared = preparePost(req, deps, rawBody);
  if ("response" in prepared) return prepared.response;
  return persistPost(req, deps, prepared.answer);
}

type PreparePostResult = { response: HandlerResponse } | { answer: Answer };

function preparePost(req: HandlerRequest, deps: HandlerDeps, rawBody: string): PreparePostResult {
  if (isBodyTooLarge(rawBody, deps.config.bodyLimitBytes)) {
    return { response: jsonCors(req, deps, 413, { error: "payload_too_large" }) };
  }
  const parsed = parseJson(rawBody);
  if (parsed === undefined) {
    return { response: jsonCors(req, deps, 400, { error: "invalid_json" }) };
  }
  const validated = validateAnswer(parsed);
  if (!validated.ok) {
    return { response: jsonCors(req, deps, 400, { errors: validated.errors }) };
  }
  if (isHoneypotTripped(parsed)) {
    return { response: withCors(req, deps, { status: 204, headers: {} }) };
  }
  return { answer: validated.answer };
}

function persistPost(req: HandlerRequest, deps: HandlerDeps, answer: Answer): HandlerResponse {
  const now = deps.clock();
  if (!deps.rateLimiter.allow(req.clientIp, now, deps.config.rateLimitPerHour)) {
    return jsonCors(req, deps, 429, { error: "rate_limited" });
  }
  const store = insertAnswer(deps.db, answer, now.toISOString());
  const status = store === "inserted" ? 201 : 200;
  return withCors(req, deps, { status, headers: {} });
}

function isBodyTooLarge(rawBody: string, limitBytes: number): boolean {
  return Buffer.byteLength(rawBody, "utf8") > limitBytes;
}

function jsonCors(
  req: HandlerRequest,
  deps: HandlerDeps,
  status: number,
  payload: Record<string, unknown>,
): HandlerResponse {
  return withCors(req, deps, {
    status,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

function parseJson(raw: string): unknown | undefined {
  if (raw.length === 0) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHoneypotTripped(parsed: unknown): boolean {
  if (!isRecord(parsed)) return false;
  const website = parsed["website"];
  return typeof website === "string" && website.length > 0;
}

export function defaultHandlerDeps(
  db: DatabaseSync,
  config: ReceiverConfig,
  clock: () => Date = () => new Date(),
): HandlerDeps {
  return { db, clock, config, rateLimiter: createRateLimiter() };
}
