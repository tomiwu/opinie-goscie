import { CATEGORIES, type AnswerCategory } from "../shared/answer";
import type { MessageKey } from "../shared/i18n/en";

export const LOW_SCORE_CATEGORIES = CATEGORIES;

const LABEL_KEYS: Record<AnswerCategory, MessageKey> = {
  room: "categoryRoom",
  cleanliness: "categoryCleanliness",
  restaurant: "categoryRestaurant",
  staff: "categoryStaff",
  noise: "categoryNoise",
  other: "categoryOther",
};

export function categoryLabelKey(category: AnswerCategory): MessageKey {
  return LABEL_KEYS[category];
}

export function toggleCategory(
  selected: readonly AnswerCategory[],
  category: AnswerCategory,
): AnswerCategory[] {
  if (selected.includes(category)) {
    return selected.filter((item) => item !== category);
  }
  return [...selected, category];
}
