import { mkdirSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db.js";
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

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
}

function envText(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw === undefined || raw === "" ? fallback : raw;
}

function envOptional(name: string): string | undefined {
  const raw = process.env[name];
  return raw === undefined || raw === "" ? undefined : raw;
}

function headerMap(req: IncomingMessage): Record<string, string | undefined> {
  const headers: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    headers[key] = Array.isArray(value) ? value[0] : value;
  }
  return headers;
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
  const port = envInt("PORT", DEFAULT_PORT);
  const host = envText("HOST", DEFAULT_HOST);
  const dataDir = envText("DATA_DIR", DEFAULT_DATA_DIR);
  const allowedOrigin = envText("ALLOWED_ORIGIN", "");
  const rateLimitPerHour = envInt("RATE_LIMIT_PER_HOUR", DEFAULT_RATE_LIMIT);
  const dashboardToken = envOptional("DASHBOARD_TOKEN");

  warnMissingDashboardToken(dashboardToken);
  mkdirSync(dataDir, { recursive: true });
  const db = openDb(join(dataDir, "answers.sqlite"));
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
