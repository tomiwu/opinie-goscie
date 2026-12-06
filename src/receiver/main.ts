import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openDb } from "./db.js";
import { defaultHandlerDeps, handleRequest } from "./handler.js";

const DEFAULT_PORT = 8787;
const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_DATA_DIR = "./receiver-data";
const DEFAULT_RATE_LIMIT = 10;
const BODY_LIMIT_BYTES = 8 * 1024;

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

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-for"];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof first === "string" && first.length > 0) {
    return first.split(",")[0]?.trim() ?? "127.0.0.1";
  }
  return req.socket.remoteAddress ?? "127.0.0.1";
}

async function readBody(req: IncomingMessage, limit: number): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > limit) throw new Error("body_too_large");
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function writeResponse(res: ServerResponse, out: ReturnType<typeof handleRequest>): void {
  for (const [key, value] of Object.entries(out.headers)) {
    res.setHeader(key, value);
  }
  res.statusCode = out.status;
  if (out.body !== undefined) res.end(out.body);
  else res.end();
}

export function startServer(): void {
  const port = envInt("PORT", DEFAULT_PORT);
  const host = envText("HOST", DEFAULT_HOST);
  const dataDir = envText("DATA_DIR", DEFAULT_DATA_DIR);
  const allowedOrigin = envText("ALLOWED_ORIGIN", "");
  const rateLimitPerHour = envInt("RATE_LIMIT_PER_HOUR", DEFAULT_RATE_LIMIT);

  mkdirSync(dataDir, { recursive: true });
  const dbPath = join(dataDir, "answers.sqlite");
  const db = openDb(dbPath);
  const deps = defaultHandlerDeps(db, {
    allowedOrigin,
    rateLimitPerHour,
    bodyLimitBytes: BODY_LIMIT_BYTES,
  });

  const server = createServer(async (req, res) => {
    try {
      let body: string | undefined;
      if (req.method === "POST" && req.url === "/api/answers") {
        body = await readBody(req, BODY_LIMIT_BYTES);
      }
      const out = handleRequest(
        {
          method: req.method ?? "GET",
          path: req.url ?? "/",
          headers: Object.fromEntries(
            Object.entries(req.headers).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
          ),
          body,
          clientIp: clientIp(req),
        },
        deps,
      );
      writeResponse(res, out);
    } catch (err) {
      const tooBig = err instanceof Error && err.message === "body_too_large";
      res.statusCode = tooBig ? 413 : 500;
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
