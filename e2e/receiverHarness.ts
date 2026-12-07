import type { Answer } from "../src/shared/answer";
import { findAnswer, listAnswers, openDb } from "../src/receiver/db";
import {
  BODY_LIMIT_BYTES,
  defaultHandlerDeps,
  handleRequest,
  type HandlerResponse,
} from "../src/receiver/handler";
import { ENDPOINT_PREVIEW_BASE } from "./feedbackEndpoint";

export type ReceiverHarness = {
  fulfill: (postData: string | null, clientIp?: string) => HandlerResponse;
  countRows: () => number;
  findRow: (id: string) => Answer | null;
  onlyRow: () => Answer | null;
};

export function createReceiverHarness(rateLimitPerHour = 10): ReceiverHarness {
  const db = openDb(":memory:");
  const deps = defaultHandlerDeps(
    db,
    {
      allowedOrigin: ENDPOINT_PREVIEW_BASE,
      rateLimitPerHour,
      bodyLimitBytes: BODY_LIMIT_BYTES,
    },
    () => new Date("2026-01-15T12:00:00.000Z"),
  );

  function fulfill(postData: string | null, clientIp = "203.0.113.1"): HandlerResponse {
    return handleRequest(
      {
        method: "POST",
        path: "/api/answers",
        headers: {
          "content-type": "application/json",
          origin: ENDPOINT_PREVIEW_BASE,
        },
        body: postData ?? "",
        clientIp,
      },
      deps,
    );
  }

  return {
    fulfill,
    countRows: () => listAnswers(db, {}).length,
    findRow: (id: string) => findAnswer(db, id),
    onlyRow: () => listAnswers(db, {})[0] ?? null,
  };
}
