import { AREAS, type Area } from "./config.js";

export { type Area } from "./config.js";

export const CATEGORIES = ["room", "cleanliness", "restaurant", "staff", "noise", "other"] as const;

export type CategoryScores = Partial<Record<Area, 1 | 2 | 3 | 4 | 5>>;

export const LANGS = ["pl", "en", "de", "uk"] as const;

export const MAX_DETAILS = 2000;
export const MAX_ROOM = 10;
export const MAX_CONTACT = 200;

export type AnswerCategory = (typeof CATEGORIES)[number];
export type Lang = (typeof LANGS)[number];
export type PublicChoice = "google" | "facebook" | null;

export type Answer = {
  id: string;
  createdAt: string;
  place: string;
  lang: Lang;
  stars: 1 | 2 | 3 | 4 | 5;
  categoryScores: CategoryScores;
  categories: AnswerCategory[];
  details: string;
  room: string;
  contact: string;
  contactConsent: boolean;
  publicChoice: PublicChoice;
};

export type ValidateResult = { ok: true; answer: Answer } | { ok: false; errors: string[] };

export type NewAnswerParams = {
  place: string;
  lang: Lang;
  stars: 1 | 2 | 3 | 4 | 5;
  categoryScores?: CategoryScores;
  categories?: AnswerCategory[];
  details?: string;
  room?: string;
  contact?: string;
  contactConsent?: boolean;
  publicChoice?: PublicChoice;
};

export type NewAnswerDeps = {
  id?: () => string;
  now?: () => Date;
};

const PUBLIC_CHOICES = ["google", "facebook"] as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PLACE_RE = /^[a-z0-9-]{1,32}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pushIf(errors: string[], code: string, bad: boolean): void {
  if (bad) errors.push(code);
}

function trimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isListed<T extends string>(values: readonly T[], value: string): value is T {
  return values.some((item) => item === value);
}

function isIso8601Utc(value: string): boolean {
  if (value.length === 0) return false;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return false;
  return new Date(parsed).toISOString() === value;
}

function isStar(value: unknown): value is Answer["stars"] {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

function readLang(value: unknown, errors: string[]): Lang {
  const text = trimmed(value);
  if (isListed(LANGS, text)) return text;
  errors.push("invalid_lang");
  return "en";
}

function readStars(value: unknown, errors: string[]): Answer["stars"] {
  if (isStar(value)) return value;
  errors.push("invalid_stars");
  return 1;
}

function readCategories(raw: unknown, errors: string[]): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    errors.push("invalid_categories");
    return [];
  }
  return raw.map((item) => trimmed(item));
}

function readCategoryScoresRaw(raw: unknown, errors: string[]): Record<string, unknown> {
  if (raw === undefined) return {};
  if (!isRecord(raw)) {
    errors.push("invalid_category_scores");
    return {};
  }
  return raw;
}

function validateCategoryScores(
  stars: Answer["stars"],
  raw: Record<string, unknown>,
  errors: string[],
): CategoryScores {
  if (stars === 5) {
    pushIf(errors, "category_scores_not_allowed", Object.keys(raw).length > 0);
    return {};
  }
  const out: CategoryScores = {};
  for (const key of Object.keys(raw)) {
    if (!isListed(AREAS, key)) {
      errors.push("invalid_area");
      continue;
    }
    const value = raw[key];
    if (!isStar(value)) {
      errors.push("invalid_area_score");
      continue;
    }
    out[key] = value;
  }
  return out;
}

function validateCategories(
  stars: Answer["stars"],
  categories: string[],
  errors: string[],
): AnswerCategory[] {
  if (stars >= 4) {
    pushIf(errors, "categories_not_allowed", categories.length > 0);
    return [];
  }
  const out: AnswerCategory[] = [];
  const seen = new Set<string>();
  for (const item of categories) {
    if (!isListed(CATEGORIES, item)) {
      errors.push("invalid_category");
      continue;
    }
    if (seen.has(item)) {
      errors.push("duplicate_category");
      continue;
    }
    seen.add(item);
    out.push(item);
  }
  return out;
}

function readText(
  value: unknown,
  max: number,
  typeCode: string,
  lengthCode: string,
  errors: string[],
): string {
  if (value === undefined) return "";
  if (typeof value !== "string") {
    errors.push(typeCode);
    return "";
  }
  const text = value.trim();
  pushIf(errors, lengthCode, text.length > max);
  return text;
}

function readConsent(value: unknown, contact: string, errors: string[]): boolean {
  if (value === true) return true;
  if (value === false || value === undefined) {
    pushIf(errors, "contact_without_consent", contact.length > 0);
    return false;
  }
  errors.push("invalid_contact_consent");
  return false;
}

function readPublicChoice(value: unknown, errors: string[]): PublicChoice {
  if (value === null) return null;
  const text = trimmed(value);
  if (isListed(PUBLIC_CHOICES, text)) return text;
  errors.push("invalid_public_choice");
  return null;
}

function readFields(record: Record<string, unknown>, errors: string[]): Answer {
  const id = trimmed(record.id);
  const createdAt = trimmed(record.createdAt);
  const place = trimmed(record.place);
  pushIf(errors, "invalid_id", !UUID_RE.test(id));
  pushIf(errors, "invalid_created_at", !isIso8601Utc(createdAt));
  pushIf(errors, "invalid_place", !PLACE_RE.test(place));
  const lang = readLang(record.lang, errors);
  const stars = readStars(record.stars, errors);
  const categories = validateCategories(stars, readCategories(record.categories, errors), errors);
  const categoryScores = validateCategoryScores(
    stars,
    readCategoryScoresRaw(record.categoryScores, errors),
    errors,
  );
  const details = readText(
    record.details,
    MAX_DETAILS,
    "invalid_details",
    "details_too_long",
    errors,
  );
  const room = readText(record.room, MAX_ROOM, "invalid_room", "room_too_long", errors);
  const contact = readText(
    record.contact,
    MAX_CONTACT,
    "invalid_contact",
    "contact_too_long",
    errors,
  );
  const contactConsent = readConsent(record.contactConsent, contact, errors);
  const publicChoice = readPublicChoice(record.publicChoice, errors);
  return {
    id,
    createdAt,
    place,
    lang,
    stars,
    categoryScores,
    categories,
    details,
    room,
    contact,
    contactConsent,
    publicChoice,
  };
}

export function validateAnswer(input: unknown): ValidateResult {
  if (!isRecord(input)) return { ok: false, errors: ["invalid_input"] };
  const errors: string[] = [];
  const answer = readFields(input, errors);
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, answer };
}

function textOrEmpty(value: string | undefined): string {
  return value === undefined ? "" : value.trim();
}

function categoryScoresFor(
  stars: Answer["stars"],
  scores: CategoryScores | undefined,
): CategoryScores {
  if (stars === 5 || scores === undefined) return {};
  return { ...scores };
}

function contactFor(contact: string | undefined, consent: boolean): string {
  if (!consent) return "";
  return textOrEmpty(contact);
}

export function newAnswer(params: NewAnswerParams, deps: NewAnswerDeps = {}): Answer {
  const contactConsent = params.contactConsent ?? false;
  const stars = params.stars;
  return {
    id: deps.id ? deps.id() : crypto.randomUUID(),
    createdAt: (deps.now ? deps.now() : new Date()).toISOString(),
    place: params.place.trim(),
    lang: params.lang,
    stars,
    categoryScores: categoryScoresFor(stars, params.categoryScores),
    categories: [],
    details: textOrEmpty(params.details),
    room: textOrEmpty(params.room),
    contact: contactFor(params.contact, contactConsent),
    contactConsent,
    publicChoice: params.publicChoice ?? null,
  };
}
