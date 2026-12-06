import { langFromStorage, pickLang, type Lang } from "../shared/lang.js";

export function resolveInitialLang(navigatorLanguages: readonly string[]): Lang {
  return langFromStorage() ?? pickLang(navigatorLanguages);
}
