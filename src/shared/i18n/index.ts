import type { Lang } from "../lang.js";
import { de } from "./de.js";
import { en, type MessageKey, type Messages } from "./en.js";
import { pl } from "./pl.js";
import { uk } from "./uk.js";

export type { MessageKey };

const catalogs: Record<Lang, Messages> = { pl, en, de, uk };

export function t(lang: Lang, key: MessageKey): string {
  return catalogs[lang][key];
}
