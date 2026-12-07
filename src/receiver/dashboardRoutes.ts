import type { DatabaseSync } from "node:sqlite";
import { renderAnswersCsv } from "./answersCsv.js";
import { dashboardAuthorized } from "./dashboardAuth.js";
import { parseDashboardFilters } from "./dashboardFilters.js";
import { renderDashboardHtml } from "./dashboardHtml.js";
import { countStars, deleteAnswer, listAnswers } from "./db.js";
import { formatWarsawDateTime } from "./formatWarsaw.js";
import type { HandlerRequest, HandlerResponse } from "./handler.js";

export function handleDashboardGet(
  req: HandlerRequest,
  db: DatabaseSync,
  dashboardToken: string | undefined,
): HandlerResponse {
  return handleDashboardRoute(req, db, dashboardToken, "html");
}

export function handleAnswersCsvGet(
  req: HandlerRequest,
  db: DatabaseSync,
  dashboardToken: string | undefined,
): HandlerResponse {
  return handleDashboardRoute(req, db, dashboardToken, "csv");
}

export function handleAnswerDeletePost(
  req: HandlerRequest,
  db: DatabaseSync,
  dashboardToken: string | undefined,
  answerId: string,
): HandlerResponse {
  const url = new URL(req.path, "http://localhost");
  if (!dashboardAuthorized(dashboardToken, req.headers, url.searchParams)) {
    return {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8" },
      body: "Unauthorized",
    };
  }
  if (!deleteAnswer(db, answerId)) {
    return {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
      body: "Not found",
    };
  }
  return {
    status: 303,
    headers: { location: dashboardLocationAfterDelete(url.searchParams) },
  };
}

function dashboardLocationAfterDelete(params: URLSearchParams): string {
  const token = params.get("token");
  if (token === null) return "/dashboard";
  return `/dashboard?token=${encodeURIComponent(token)}`;
}

type DashboardKind = "html" | "csv";

function handleDashboardRoute(
  req: HandlerRequest,
  db: DatabaseSync,
  dashboardToken: string | undefined,
  kind: DashboardKind,
): HandlerResponse {
  const url = new URL(req.path, "http://localhost");
  if (!dashboardAuthorized(dashboardToken, req.headers, url.searchParams)) {
    return {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8" },
      body: "Unauthorized",
    };
  }
  const filters = parseDashboardFilters(url.searchParams);
  const rows = listAnswers(db, filters);
  const queryString = url.search;
  if (kind === "csv") return csvResponse(rows);
  const starCounts = countStars(db, filters);
  const body = renderDashboardHtml({
    rows,
    starCounts,
    filters,
    queryString,
    formatDate: formatWarsawDateTime,
    formToken: queryTokenForForm(dashboardToken, url.searchParams),
  });
  return { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body };
}

function queryTokenForForm(
  dashboardToken: string | undefined,
  params: URLSearchParams,
): string | undefined {
  if (dashboardToken === undefined) return undefined;
  const queryToken = params.get("token");
  if (queryToken !== dashboardToken) return undefined;
  return queryToken;
}

function csvResponse(rows: ReturnType<typeof listAnswers>): HandlerResponse {
  const body = renderAnswersCsv(rows, formatWarsawDateTime);
  return {
    status: 200,
    headers: { "content-type": "text/csv; charset=utf-8" },
    body,
  };
}
