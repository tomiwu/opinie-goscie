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

export function withCategory(
  selected: readonly AnswerCategory[],
  category: AnswerCategory,
  checked: boolean,
): AnswerCategory[] {
  const has = selected.includes(category);
  if (has === checked) return selected.slice();
  if (checked) return [...selected, category];
  return selected.filter((item) => item !== category);
}
