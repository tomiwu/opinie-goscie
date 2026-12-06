export const CATEGORIES = ["room", "cleanliness", "restaurant", "staff", "noise", "other"] as const;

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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PLACE_RE = /^[a-z0-9-]{1,32}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function pushIf(errors: string[], code: string, bad: boolean): void {
  if (bad) errors.push(code);
}

function isUuid(id: string): boolean {
  return UUID_RE.test(id);
}

function isIso8601Utc(value: string): boolean {
  if (value.length === 0) return false;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return false;
  return new Date(parsed).toISOString() === value;
}

function isLang(value: string): value is Lang {
  return (LANGS as readonly string[]).includes(value);
}

function isStar(value: unknown): value is Answer["stars"] {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

function isCategory(value: string): value is AnswerCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}

function readCategories(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => (typeof item === "string" ? item : ""));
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
    if (!isCategory(item)) {
      pushIf(errors, "invalid_category", true);
      continue;
    }
    if (seen.has(item)) {
      pushIf(errors, "duplicate_category", true);
      continue;
    }
    seen.add(item);
    out.push(item);
  }
  return out;
}

function validatePublicChoice(value: unknown, errors: string[]): PublicChoice {
  if (value === null) return null;
  if (value === "google" || value === "facebook") return value;
  pushIf(errors, "invalid_public_choice", true);
  return null;
}

function validateContactConsent(contact: string, contactConsent: boolean, errors: string[]): void {
  pushIf(errors, "contact_without_consent", contact.length > 0 && !contactConsent);
}

function readBoolean(value: unknown): boolean {
  return value === true;
}

function readFields(
  record: Record<string, unknown>,
  errors: string[],
): {
  id: string;
  createdAt: string;
  place: string;
  lang: Lang;
  stars: Answer["stars"];
  categories: AnswerCategory[];
  details: string;
  room: string;
  contact: string;
  contactConsent: boolean;
  publicChoice: PublicChoice;
} {
  const id = trimString(record.id);
  const createdAt = trimString(record.createdAt);
  const place = trimString(record.place);
  const langRaw = trimString(record.lang);
  const details = trimString(record.details);
  const room = trimString(record.room);
  const contact = trimString(record.contact);
  const contactConsent = readBoolean(record.contactConsent);
  const starsRaw = record.stars;

  pushIf(errors, "invalid_id", !isUuid(id));
  pushIf(errors, "invalid_created_at", !isIso8601Utc(createdAt));
  pushIf(errors, "invalid_place", !PLACE_RE.test(place));

  let lang: Lang = "en";
  if (isLang(langRaw)) {
    lang = langRaw;
  } else {
    pushIf(errors, "invalid_lang", true);
  }

  let stars: Answer["stars"] = 1;
  if (isStar(starsRaw)) {
    stars = starsRaw;
  } else {
    pushIf(errors, "invalid_stars", true);
  }

  const categories = validateCategories(stars, readCategories(record.categories), errors);

  pushIf(errors, "details_too_long", details.length > MAX_DETAILS);
  pushIf(errors, "room_too_long", room.length > MAX_ROOM);
  pushIf(errors, "contact_too_long", contact.length > MAX_CONTACT);
  validateContactConsent(contact, contactConsent, errors);

  const publicChoice = validatePublicChoice(record.publicChoice, errors);

  return {
    id,
    createdAt,
    place,
    lang,
    stars,
    categories,
    details,
    room,
    contact,
    contactConsent,
    publicChoice,
  };
}

export function validateAnswer(input: unknown): ValidateResult {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { ok: false, errors: ["invalid_input"] };
  }
  const fields = readFields(input, errors);
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, answer: fields };
}

function defaultCategories(
  stars: Answer["stars"],
  categories: AnswerCategory[] | undefined,
): AnswerCategory[] {
  if (stars >= 4) return [];
  return categories ?? [];
}

function resolvedContact(contact: string | undefined, contactConsent: boolean): string {
  if (!contactConsent) return "";
  return (contact ?? "").trim();
}

function resolveId(deps: NewAnswerDeps): string {
  if (deps.id) return deps.id();
  return crypto.randomUUID();
}

function resolveCreatedAt(deps: NewAnswerDeps): string {
  if (deps.now) return deps.now().toISOString();
  return new Date().toISOString();
}

function optionalTrim(value: string | undefined): string {
  if (value === undefined) return "";
  return value.trim();
}

function buildAnswerBody(params: NewAnswerParams, id: string, createdAt: string): Answer {
  const contactConsent = params.contactConsent ?? false;
  const stars = params.stars;
  return {
    id,
    createdAt,
    place: params.place.trim(),
    lang: params.lang,
    stars,
    categories: defaultCategories(stars, params.categories),
    details: optionalTrim(params.details),
    room: optionalTrim(params.room),
    contact: resolvedContact(params.contact, contactConsent),
    contactConsent,
    publicChoice: params.publicChoice ?? null,
  };
}

export function newAnswer(params: NewAnswerParams, deps: NewAnswerDeps = {}): Answer {
  const id = resolveId(deps);
  const createdAt = resolveCreatedAt(deps);
  return buildAnswerBody(params, id, createdAt);
}
