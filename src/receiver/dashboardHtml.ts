import { AREAS, HOTEL_NAME } from "../shared/config.js";
import type { StarCounts, StoredAnswerRow } from "./db.js";
import type { DashboardFilters } from "./dashboardFilters.js";
import { escapeHtml } from "./escapeHtml.js";

const BRAND_CSS = `
:root{--paper:#fbf7ef;--surface:#f3ebdd;--card:#ffffff;--ink:#1f1a14;--muted:#5c5245;--gold:#d6a317;--on-gold:#1f1a14;--link:#1f5f86;--focus:#1f5f86;--line:#d9cdb8;--night:#0e1a22;--night-text:#f2eee6;--sans:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--serif:"Fraunces",Georgia,serif;--r-md:12px;--target-min:44px}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);line-height:1.5}
header{background:var(--night);color:var(--night-text);padding:1rem 1.25rem}
h1{font-family:var(--serif);font-weight:500;font-size:1.35rem;margin:0}
main{padding:1rem 1.25rem 2rem}
.counts{display:flex;flex-wrap:wrap;gap:0.5rem;margin:0 0 1rem}
.count{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:0.35rem 0.75rem}
.filters{display:grid;gap:0.5rem;margin-bottom:1rem}
.filters label{display:flex;flex-direction:column;gap:0.25rem;font-size:0.9rem}
input,select,button{min-height:var(--target-min);font:inherit}
button{background:var(--gold);color:var(--on-gold);border:0;border-radius:var(--r-md);padding:0 1rem;cursor:pointer}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line)}
th,td{border:1px solid var(--line);padding:0.5rem;text-align:left;vertical-align:top;font-size:0.9rem}
th.area,td.area{width:2.25rem;text-align:center;padding:0.5rem 0.25rem}
th{background:var(--surface)}
a{color:var(--link)}
a.download{display:inline-flex;align-items:center;min-height:var(--target-min)}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
`.replace(/\n/g, "");

export function renderDashboardHtml(input: {
  rows: StoredAnswerRow[];
  starCounts: StarCounts;
  filters: DashboardFilters;
  queryString: string;
  formatDate: (iso: string) => string;
  formToken?: string;
}): string {
  const title = escapeHtml(HOTEL_NAME);
  return `<!DOCTYPE html>
<html lang="en">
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
${filtersHtml(input.filters, input.formToken)}
<p><a class="download" href="/api/answers.csv${escapeHtml(input.queryString)}">Download CSV</a></p>
${tableHtml(input.rows, input.formatDate, input.queryString)}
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

function filtersHtml(filters: DashboardFilters, formToken: string | undefined): string {
  return `<form class="filters" method="get" action="/dashboard">
${tokenField(formToken)}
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

function tokenField(formToken: string | undefined): string {
  if (formToken === undefined) return "";
  return `<input type="hidden" name="token" value="${escapeHtml(formToken)}">`;
}

function starOptions(current: DashboardFilters["stars"]): string {
  return ([1, 2, 3, 4, 5] as const)
    .map((n) => `<option value="${n}"${sel(current === n)}>${n}</option>`)
    .join("");
}

function sel(on: boolean): string {
  return on ? " selected" : "";
}

function tableHtml(
  rows: StoredAnswerRow[],
  formatDate: (iso: string) => string,
  queryString: string,
): string {
  const areaHead = AREAS.map((id) => `<th class="area" scope="col">${escapeHtml(id)}</th>`).join(
    "",
  );
  const head = `<tr><th>Date</th><th>Place</th><th>Stars</th>${areaHead}<th>Categories</th><th>Details</th><th>Room</th><th>Contact</th><th>Language</th><th>Actions</th></tr>`;
  const body = rows.map((row) => rowHtml(row, formatDate, queryString)).join("");
  return `<div class="table-wrap"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}

function rowHtml(
  row: StoredAnswerRow,
  formatDate: (iso: string) => string,
  queryString: string,
): string {
  const areaCells = AREAS.map((id) => areaCell(row.categoryScores[id])).join("");
  return `<tr>
<td>${escapeHtml(formatDate(row.receivedAt))}</td>
<td>${escapeHtml(row.place)}</td>
<td>${row.stars}</td>
${areaCells}
<td>${escapeHtml(row.categories.join(", "))}</td>
<td>${escapeHtml(row.details)}</td>
<td>${escapeHtml(row.room)}</td>
<td>${escapeHtml(row.contact)}</td>
<td>${escapeHtml(row.lang)}</td>
<td>${deleteFormHtml(row.id, queryString)}</td>
</tr>`;
}

function areaCell(score: number | undefined): string {
  const text = score === undefined ? "" : String(score);
  return `<td class="area">${escapeHtml(text)}</td>`;
}

function deleteFormHtml(answerId: string, queryString: string): string {
  const action = `/api/answers/${encodeURIComponent(answerId)}/delete${queryString}`;
  return `<form method="post" action="${escapeHtml(action)}"><button type="submit">Delete</button></form>`;
}
