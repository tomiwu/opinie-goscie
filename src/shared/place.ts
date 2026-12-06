import type { PlacesConfig } from "./config.js";

const PLACE_ID_RE = /^[a-z0-9-]{1,32}$/;

function queryValue(search: string, name: string): string {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  if (raw.length === 0) return "";
  return new URLSearchParams(raw).get(name)?.trim() ?? "";
}

function isKnownPlace(id: string, places: PlacesConfig): boolean {
  return id in places;
}

export function parsePlace(search: string, places: PlacesConfig): string {
  const id = queryValue(search, "place");
  if (id.length === 0) return "unknown";
  if (!PLACE_ID_RE.test(id)) return "unknown";
  if (!isKnownPlace(id, places)) return "unknown";
  return id;
}
