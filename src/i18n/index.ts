import en, { type Dict } from "./en";
import fr from "./fr";
import type { Locale } from "@/config/site";

const dicts: Record<Locale, Dict> = { en, fr };

export function getDict(locale: Locale): Dict {
  return dicts[locale] ?? en;
}

export type { Dict };
