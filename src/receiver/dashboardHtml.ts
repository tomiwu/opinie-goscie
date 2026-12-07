import { HOTEL_NAME } from "../shared/config.js";
import type { StarCounts, StoredAnswerRow } from "./db.js";
import type { DashboardFilters } from "./dashboardFilters.js";
import { escapeHtml } from "./escapeHtml.js";

const BRAND_CSS = `
:root{--paper:#fbf7ef;--surface:#f3ebdd;--card:#fff;--ink:#1f1a14;--muted:#5c5245;--gold:#d6a317;--link:#1f5f86;--line:#d9cdb8;--night:#0e1a22;--night-text:#f2eee6;--sans:system-ui,sans-serif;--serif:Georgia,serif;--r-md:12px;--target-min:44px}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);line-height:1.5}
header{background:var(--night);color:var(--night-text);padding:1rem 1.25rem}
h1{font-family:var(--serif);font-weight:500;font-size:1.35rem;margin:0}
main{padding:1rem 1.25rem 2rem}
.counts{display:flex;flex-wrap:wrap;gap:0.5rem;margin:0 0 1rem}
.count{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:0.35rem 0.75rem}
.filters{display:grid;gap:0.5rem;margin-bottom:1rem}
.filters label{display:flex;flex-direction:column;gap:0.25rem;font-size:0.9rem}
input,select,button{min-height:var(--target-min);font:inherit}
button{background:var(--gold);border:0;border-radius:var(--r-md);padding:0 1rem;cursor:pointer}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line)}
th,td{border:1px solid var(--line);padding:0.5rem;text-align:left;vertical-align:top;font-size:0.9rem}
th{background:var(--surface)}
a{color:var(--link)}
`.replace(/\n/g, "");

export function renderDashboardHtml(input: {
  rows: StoredAnswerRow[];
  starCounts: StarCounts;
  filters: DashboardFilters;
  queryString: string;
  formatDate: (iso: string) => string;
}): string {
  const title = escapeHtml(HOTEL_NAME);
  return `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — dashboard</title>
<style>${BRAND_CSS}</style>
</head>
<body>
<header><h1>${title}</h1><p>Guest feedback</p></header>
<main>
${countsHtml(input.starCounts)}
${filtersHtml(input.filters)}
<p><a href="/api/answers.csv${input.queryString}">Download CSV</a></p>
${tableHtml(input.rows, input.formatDate)}
</main>
</body>
</html>`;
}

function countsHtml(counts: StarCounts): string {
  const items = ([5, 4, 3, 2, 1] as const).map(
    (star) => `<div class="count">${star}★: ${counts[star]}</div>`,
  );
  return `<div class="counts" aria-label="Star counts">${items.join("")}</div>`;
}

function filtersHtml(filters: DashboardFilters): string {
  return `<form class="filters" method="get" action="/dashboard">
<label>Stars
<select name="stars">
<option value="">All</option>
<option value="low"${sel(filters.stars === "low")}>1–3 (low)</option>
${starOptions(filters.stars)}
</select>
</label>
<label>Place
<input name="place" value="${escapeHtml(filters.place ?? "")}" maxlength="32">
</label>
<label>From
<input type="date" name="from" value="${escapeHtml(filters.from ?? "")}">
</label>
<label>To
<input type="date" name="to" value="${escapeHtml(filters.to ?? "")}">
</label>
<button type="submit">Filter</button>
</form>`;
}

function starOptions(current: DashboardFilters["stars"]): string {
  return ([1, 2, 3, 4, 5] as const)
    .map((n) => `<option value="${n}"${sel(current === n)}>${n}</option>`)
    .join("");
}

function sel(on: boolean): string {
  return on ? " selected" : "";
}

function tableHtml(rows: StoredAnswerRow[], formatDate: (iso: string) => string): string {
  const head = `<tr><th>Date</th><th>Place</th><th>Stars</th><th>Categories</th><th>Details</th><th>Room</th><th>Contact</th><th>Language</th></tr>`;
  const body = rows.map((row) => rowHtml(row, formatDate)).join("");
  return `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

function rowHtml(row: StoredAnswerRow, formatDate: (iso: string) => string): string {
  return `<tr>
<td>${escapeHtml(formatDate(row.receivedAt))}</td>
<td>${escapeHtml(row.place)}</td>
<td>${row.stars}</td>
<td>${escapeHtml(row.categories.join(", "))}</td>
<td>${escapeHtml(row.details)}</td>
<td>${escapeHtml(row.room)}</td>
<td>${escapeHtml(row.contact)}</td>
<td>${escapeHtml(row.lang)}</td>
</tr>`;
}
