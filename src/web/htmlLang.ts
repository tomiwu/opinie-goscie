import type { Lang } from "../shared/lang.js";

export function applyHtmlLang(lang: Lang): void {
  document.documentElement.lang = lang;
}
