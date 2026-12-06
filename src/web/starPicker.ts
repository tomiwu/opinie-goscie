import type { MessageKey } from "../shared/i18n/index.js";
import type { StarRating } from "../shared/flow.js";

const STAR_ARIA: readonly MessageKey[] = [
  "starAria1",
  "starAria2",
  "starAria3",
  "starAria4",
  "starAria5",
];

export function starAriaKey(stars: StarRating): MessageKey {
  const key = STAR_ARIA[stars - 1];
  if (key === undefined) throw new Error("Invalid star value");
  return key;
}

function arrowDelta(key: string): number {
  if (key === "ArrowRight" || key === "ArrowDown") return 1;
  if (key === "ArrowLeft" || key === "ArrowUp") return -1;
  return 0;
}

export function starOnArrowKey(current: StarRating | null, key: string): StarRating | null {
  const delta = arrowDelta(key);
  if (delta === 0) return null;
  const base = current ?? 3;
  const next = Math.min(5, Math.max(1, base + delta));
  return next as StarRating;
}

export const STAR_VALUES: readonly StarRating[] = [1, 2, 3, 4, 5];
