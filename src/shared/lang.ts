export type Lang = "pl" | "en" | "de" | "uk";

const SUPPORTED: readonly Lang[] = ["pl", "en", "de", "uk"];
const FALLBACK: Lang = "en";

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
