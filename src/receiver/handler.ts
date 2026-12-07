import type { DatabaseSync } from "node:sqlite";
import { validateAnswer, type Answer } from "../shared/answer.js";
import {
  handleAnswerDeletePost,
  handleAnswersCsvGet,
  handleDashboardGet,
} from "./dashboardRoutes.js";
import { findAnswer, storeAnswer } from "./db.js";
import { createRateLimiter, type RateLimiter } from "./rateLimit.js";

export const BODY_LIMIT_BYTES = 8 * 1024;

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
  dashboardToken?: string;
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
  const answers = routeAnswers(req, deps);
  if (answers !== undefined) return answers;
  const deleteOne = routeAnswerDelete(req, deps);
  if (deleteOne !== undefined) return deleteOne;
  const dashboard = routeDashboard(req, deps);
  if (dashboard !== undefined) return dashboard;
  return withCors(req, deps, { status: 404, headers: {}, body: "Not found" });
}

function routeAnswers(req: HandlerRequest, deps: HandlerDeps): HandlerResponse | undefined {
  if (requestPathname(req.path) !== "/api/answers") return undefined;
  if (req.method === "OPTIONS") return handleOptions(req, deps);
  if (req.method === "POST") return handlePost(req, deps);
  return undefined;
}

function routeAnswerDelete(req: HandlerRequest, deps: HandlerDeps): HandlerResponse | undefined {
  if (req.method !== "POST") return undefined;
  const url = new URL(req.path, "http://localhost");
  const match = url.pathname.match(/^\/api\/answers\/([^/]+)\/delete$/);
  if (match === null) return undefined;
  const id = match[1];
  if (id === undefined) return undefined;
  return handleAnswerDeletePost(req, deps.db, deps.dashboardToken, id);
}

function routeDashboard(req: HandlerRequest, deps: HandlerDeps): HandlerResponse | undefined {
  if (req.method !== "GET") return undefined;
  const pathname = requestPathname(req.path);
  if (pathname === "/dashboard") return handleDashboardGet(req, deps.db, deps.dashboardToken);
  if (pathname === "/api/answers.csv") {
    return handleAnswersCsvGet(req, deps.db, deps.dashboardToken);
  }
  return undefined;
}

function requestPathname(path: string): string {
  return new URL(path, "http://localhost").pathname;
}

function requestOrigin(req: HandlerRequest): string {
  return req.headers["origin"] ?? "";
}

function withCors(req: HandlerRequest, deps: HandlerDeps, res: HandlerResponse): HandlerResponse {
  const origin = requestOrigin(req);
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
  const origin = requestOrigin(req);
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
  if (honeypotFilled(websiteOf(parsed))) {
    return { response: withCors(req, deps, { status: 204, headers: {} }) };
  }
  return { answer: validated.answer };
}

function persistPost(req: HandlerRequest, deps: HandlerDeps, answer: Answer): HandlerResponse {
  const now = deps.clock();
  const existing = findAnswer(deps.db, answer.id);
  if (
    existing === null &&
    !deps.rateLimiter.allow(req.clientIp, now, deps.config.rateLimitPerHour)
  ) {
    return jsonCors(req, deps, 429, { error: "rate_limited" });
  }
  const store = storeAnswer(deps.db, answer, now.toISOString());
  if (store === "inserted") {
    return withCors(req, deps, { status: 201, headers: {} });
  }
  return jsonCors(req, deps, 200, { status: store });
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

function websiteOf(parsed: unknown): unknown {
  return (parsed as Record<string, unknown>)["website"];
}

function honeypotFilled(value: unknown): boolean {
  if (typeof value === "string") return value.length > 0;
  return value !== undefined && value !== null;
}

export function defaultHandlerDeps(
  db: DatabaseSync,
  config: ReceiverConfig,
  clock: () => Date = () => new Date(),
): HandlerDeps {
  return { db, clock, config, rateLimiter: createRateLimiter() };
}
