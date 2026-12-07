import { mkdirSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { envInt, envOptional, envText } from "./env.js";
import { openDb } from "./db.js";
import { purge, purgeOptionsFromEnv } from "./purge.js";
import {
  BODY_LIMIT_BYTES,
  defaultHandlerDeps,
  handleRequest,
  type HandlerResponse,
} from "./handler.js";
import { warnMissingDashboardToken } from "./dashboardWarn.js";
import { readBody, socketIp } from "./http.js";

const DEFAULT_PORT = 8787;
const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_DATA_DIR = "./receiver-data";
const DEFAULT_RATE_LIMIT = 10;
const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

function headerMap(req: IncomingMessage): Record<string, string | undefined> {
  const headers: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    headers[key] = Array.isArray(value) ? value[0] : value;
  }
  return headers;
}

function runRetentionPurge(db: ReturnType<typeof openDb>, clock: () => Date): void {
  purge(db, clock(), purgeOptionsFromEnv());
}

function writeResponse(res: ServerResponse, out: HandlerResponse): void {
  for (const [key, value] of Object.entries(out.headers)) {
    res.setHeader(key, value);
  }
  res.statusCode = out.status;
  if (out.body !== undefined) res.end(out.body);
  else res.end();
}

async function postBody(req: IncomingMessage): Promise<string | undefined> {
  if (req.method !== "POST" || req.url !== "/api/answers") return undefined;
  return readBody(req, BODY_LIMIT_BYTES);
}

export function startServer(): void {
  const env = process.env;
  const port = envInt(env, "PORT", DEFAULT_PORT);
  const host = envText(env, "HOST", DEFAULT_HOST);
  const dataDir = envText(env, "DATA_DIR", DEFAULT_DATA_DIR);
  const allowedOrigin = envText(env, "ALLOWED_ORIGIN", "");
  const rateLimitPerHour = envInt(env, "RATE_LIMIT_PER_HOUR", DEFAULT_RATE_LIMIT);
  const dashboardToken = envOptional(env, "DASHBOARD_TOKEN");

  warnMissingDashboardToken(dashboardToken);
  mkdirSync(dataDir, { recursive: true });
  const db = openDb(join(dataDir, "answers.sqlite"));
  const clock = (): Date => new Date();
  runRetentionPurge(db, clock);
  setInterval(() => runRetentionPurge(db, clock), PURGE_INTERVAL_MS);
  const deps = {
    ...defaultHandlerDeps(db, {
      allowedOrigin,
      rateLimitPerHour,
      bodyLimitBytes: BODY_LIMIT_BYTES,
    }),
    dashboardToken,
  };

  const server = createServer(async (req, res) => {
    try {
      const out = handleRequest(
        {
          method: req.method ?? "GET",
          path: req.url ?? "/",
          headers: headerMap(req),
          body: await postBody(req),
          clientIp: socketIp({
            remoteAddress: req.socket.remoteAddress,
            forwardedFor: req.headers["x-forwarded-for"],
          }),
        },
        deps,
      );
      writeResponse(res, out);
    } catch {
      res.statusCode = 500;
      res.end();
    }
  });

  server.listen(port, host, () => {
    process.stdout.write(`Receiver listening on http://${host}:${port}\n`);
  });
}

const isDirectRun =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) startServer();
