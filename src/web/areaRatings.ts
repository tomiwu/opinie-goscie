import type { Area } from "../shared/config.js";
import type { CategoryScores } from "../shared/answer.js";
import type { StarRating } from "../shared/flow.js";
import type { MessageKey } from "../shared/i18n/en.js";
import type { Lang } from "../shared/lang.js";
import { t } from "../shared/i18n/index.js";

const STAY_LABELS: Record<Area, MessageKey> = {
  room: "categoryRoom",
  cleanliness: "categoryCleanliness",
  restaurant: "categoryRestaurant",
  staff: "categoryStaff",
  spa: "categorySpa",
  noise: "categoryNoise",
};

const RESTAURANT_LABELS: Partial<Record<Area, MessageKey>> = {
  restaurant: "categoryFoodDrink",
  staff: "categoryService",
  cleanliness: "categoryCleanliness",
  noise: "categoryAtmosphere",
};

export function areaLabelKey(area: Area, place: string): MessageKey {
  if (place === "restaurant") {
    const label = RESTAURANT_LABELS[area];
    if (label) return label;
  }
  return STAY_LABELS[area];
}

export function areasLeadText(lang: Lang, stars: StarRating): string {
  return t(lang, "areasLead").replace("{n}", String(stars));
}

export function setAreaScore(
  scores: CategoryScores,
  area: Area,
  rating: StarRating | null,
): CategoryScores {
  const next = { ...scores };
  if (rating === null) {
    return Object.fromEntries(
      Object.entries(next).filter(([key]) => key !== area),
    ) as CategoryScores;
  }
  next[area] = rating;
  return next;
}

export function areaScoreValue(scores: CategoryScores, area: Area): StarRating | null {
  return scores[area] ?? null;
}
