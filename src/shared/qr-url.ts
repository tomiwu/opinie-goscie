import { places } from "./config.js";

export function qrUrl(base: string, placeId: string): string {
  if (!Object.hasOwn(places, placeId)) {
    throw new Error("unknown_place");
  }
  const url = new URL(base);
  if (!url.pathname.endsWith("/")) {
    url.pathname = `${url.pathname}/`;
  }
  url.searchParams.set("place", placeId);
  return url.toString();
}
