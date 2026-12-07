const STAR_LOW = "low" as const;
const PLACE_RE = /^[a-z0-9-]{1,32}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type DashboardStarFilter = 1 | 2 | 3 | 4 | 5 | typeof STAR_LOW;

export type DashboardFilters = {
  stars?: DashboardStarFilter;
  place?: string;
  from?: string;
  to?: string;
};

export function parseDashboardFilters(params: URLSearchParams): DashboardFilters {
  const filters: DashboardFilters = {};
  readStars(params.get("stars"), filters);
  readPlace(params.get("place"), filters);
  readDate(params.get("from"), "from", filters);
  readDate(params.get("to"), "to", filters);
  return filters;
}

function readStars(raw: string | null, filters: DashboardFilters): void {
  const star = parseStarFilter(raw);
  if (star !== undefined) filters.stars = star;
}

function parseStarFilter(raw: string | null): DashboardFilters["stars"] | undefined {
  if (raw === null || raw === "") return undefined;
  if (raw === STAR_LOW) return STAR_LOW;
  return parseStarNumber(raw);
}

function parseStarNumber(raw: string): 1 | 2 | 3 | 4 | 5 | undefined {
  if (!/^[1-5]$/.test(raw)) return undefined;
  return Number(raw) as 1 | 2 | 3 | 4 | 5;
}

function readPlace(raw: string | null, filters: DashboardFilters): void {
  if (raw === null || raw === "") return;
  if (PLACE_RE.test(raw)) filters.place = raw;
}

function readDate(raw: string | null, key: "from" | "to", filters: DashboardFilters): void {
  if (raw === null || raw === "") return;
  if (isCalendarDate(raw)) filters[key] = raw;
}

function isCalendarDate(raw: string): boolean {
  if (!DATE_RE.test(raw)) return false;
  const year = Number(raw.slice(0, 4));
  const month = Number(raw.slice(5, 7));
  const day = Number(raw.slice(8, 10));
  const iso = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
  return iso === raw;
}
