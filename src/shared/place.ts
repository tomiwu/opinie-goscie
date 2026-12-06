import type { PlacesConfig } from "./config.js";

export function parsePlace(search: string, places: PlacesConfig): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  const id = new URLSearchParams(query).get("place")?.trim() ?? "";
  return Object.hasOwn(places, id) ? id : "unknown";
}
