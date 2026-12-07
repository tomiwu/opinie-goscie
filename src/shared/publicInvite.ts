import type { Answer, CategoryScores } from "./answer.js";

export function shouldInvitePublic(
  stars: Answer["stars"],
  categoryScores: CategoryScores,
): boolean {
  let rated = false;
  for (const score of Object.values(categoryScores)) {
    if (score === undefined) continue;
    if (score <= 3) return false;
    rated = true;
  }
  if (!rated) return stars >= 4;
  return true;
}
