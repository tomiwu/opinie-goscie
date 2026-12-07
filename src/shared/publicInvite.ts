import type { CategoryScores } from "./answer.js";

type StarRating = 1 | 2 | 3 | 4 | 5;

function hasLowAreaScore(categoryScores: CategoryScores): boolean {
  for (const score of Object.values(categoryScores)) {
    if (score !== undefined && score <= 3) return true;
  }
  return false;
}

function invitesByOverallWhenNoAreas(stars: StarRating): boolean {
  return stars === 4;
}

export function shouldInvitePublic(stars: StarRating, categoryScores: CategoryScores): boolean {
  if (stars === 5) return true;
  if (hasLowAreaScore(categoryScores)) return false;
  if (Object.keys(categoryScores).length === 0) return invitesByOverallWhenNoAreas(stars);
  return true;
}
