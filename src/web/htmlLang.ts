import type { Lang } from "../shared/lang.js";

export function applyHtmlLang(lang: Lang): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
}
