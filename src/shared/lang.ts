export type Lang = "pl" | "en" | "de" | "uk";

const SUPPORTED: readonly Lang[] = ["pl", "en", "de", "uk"];
const FALLBACK: Lang = "en";
export const LANG_STORAGE_KEY = "og-lang";

function primaryTag(tag: string): string {
  return tag.toLowerCase().split("-")[0] ?? "";
}

function asLang(code: string): Lang | null {
  return SUPPORTED.find((lang) => lang === code) ?? null;
}

export function pickLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const lang = asLang(primaryTag(tag));
    if (lang) return lang;
  }
  return FALLBACK;
}

function storage(): Storage | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function langFromStorage(): Lang | null {
  return asLang(storage()?.getItem(LANG_STORAGE_KEY) ?? "");
}

export function saveLangOverride(lang: Lang): void {
  storage()?.setItem(LANG_STORAGE_KEY, lang);
}
