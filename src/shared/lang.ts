export type Lang = "pl" | "en" | "de" | "uk";

const SUPPORTED: readonly Lang[] = ["pl", "en", "de", "uk"];
const FALLBACK: Lang = "en";
export const LANG_STORAGE_KEY = "og-lang";

function primaryTag(tag: string): string {
  return tag.toLowerCase().split("-")[0] ?? "";
}

function asLang(code: string): Lang | undefined {
  return SUPPORTED.find((lang) => lang === code);
}

export function pickLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const lang = asLang(primaryTag(tag));
    if (lang) return lang;
  }
  return FALLBACK;
}

function readStorageItem(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(LANG_STORAGE_KEY);
}

export function langFromStorage(): Lang | null {
  const raw = readStorageItem();
  if (raw === null) return null;
  return asLang(raw) ?? null;
}

export function saveLangOverride(lang: Lang): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
}
