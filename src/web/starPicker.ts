import type { MessageKey } from "../shared/i18n/index.js";
import type { StarRating } from "../shared/flow.js";

const STAR_ARIA: Record<StarRating, MessageKey> = {
  1: "starAria1",
  2: "starAria2",
  3: "starAria3",
  4: "starAria4",
  5: "starAria5",
};

export const STAR_VALUES: readonly StarRating[] = [1, 2, 3, 4, 5];

export function starAriaKey(stars: StarRating): MessageKey {
  return STAR_ARIA[stars];
}

export function starFilled(value: StarRating | null, star: StarRating): boolean {
  return value !== null && star <= value;
}

const ARROW_DELTA: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

function arrowDelta(key: string): number {
  return ARROW_DELTA[key] ?? 0;
}

export function starOnArrowKey(current: StarRating, key: string): StarRating | null {
  const delta = arrowDelta(key);
  if (delta === 0) return null;
  const next = Math.min(5, Math.max(1, current + delta));
  return next as StarRating;
}
