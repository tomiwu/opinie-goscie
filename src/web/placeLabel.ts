import type { Lang } from "../shared/lang.js";
import type { PlaceId, PlacesConfig } from "../shared/config.js";

export function placeDisplayLabel(
  placeId: string,
  lang: Lang,
  config: PlacesConfig,
): string | null {
  if (placeId === "unknown") return null;
  if (!Object.hasOwn(config, placeId)) return null;
  return config[placeId as PlaceId][lang];
}
