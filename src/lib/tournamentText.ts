// Search-engine title and automatic presentation of a tournament, written only
// from the fields the organizer filled in (nothing is guessed).
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { formatDate, formatPrice, formatShortDate, formatTime, todayNB } from "./format";
import { cityName, type Tournament } from "./listings";

const join = (locale: Locale, items: string[]) =>
  new Intl.ListFormat(locale === "fr" ? "fr-CA" : "en-CA", { type: "conjunction" }).format(items);

/** "Blast — Pickleball in Bathurst, Feb 20, 2027" */
export function tournamentTitle(x: Tournament, locale: Locale): string {
  const city = cityName(x.city, locale);
  const year = x.start_date.slice(0, 4);
  const date = x.title.includes(year)
    ? formatShortDate(locale, x.start_date)
    : formatDate(locale, x.start_date, { weekday: undefined, month: "short" });
  const where = /pickleball/i.test(x.title) ? city : `Pickleball ${locale === "fr" ? "à" : "in"} ${city}`;
  return `${x.title} — ${where}, ${date}`;
}

function dates(x: Tournament, locale: Locale): string {
  const fr = locale === "fr";
  const full = (d: string) => formatDate(locale, d, { weekday: undefined });
  const end = x.end_date && x.end_date !== x.start_date ? x.end_date : null;
  if (!end) return locale === "fr" ? `le ${full(x.start_date)}` : `on ${full(x.start_date)}`;
  const sameYear = end.slice(0, 4) === x.start_date.slice(0, 4);
  if (end.slice(0, 7) === x.start_date.slice(0, 7)) {
    const day = (d: string) => Number(d.slice(8, 10));
    const month = formatDate(locale, end, { weekday: undefined, day: undefined, year: undefined });
    const first = fr && day(x.start_date) === 1 ? "1er" : day(x.start_date);
    return fr ? `du ${first} au ${full(end)}` : `${month} ${first}–${day(end)}, ${end.slice(0, 4)}`;
  }
  const start = formatDate(locale, x.start_date, { weekday: undefined, ...(sameYear ? { year: undefined } : {}) });
  return locale === "fr" ? `du ${start} au ${full(end)}` : `from ${start} to ${full(end)}`;
}

export function tournamentIntro(x: Tournament, locale: Locale): string {
  const fr = locale === "fr";
  const o = getDict(locale).options;
  const city = cityName(x.city, locale);
  const ended = (x.end_date ?? x.start_date) < todayNB();
  const courtLabel = o.courtType[x.court_type]?.toLowerCase();
  const court = courtLabel && !x.venue_name.toLowerCase().includes(courtLabel) ? courtLabel : "";
  const time = x.start_time ? formatTime(locale, x.start_time) : "";
  const cats = (x.categories ?? []).filter((c) => c !== "other").map((c) => o.categories[c as keyof typeof o.categories]?.toLowerCase()).filter(Boolean);
  const levels = (x.levels ?? []).map((l) => o.levels[l as keyof typeof o.levels] ?? l);
  const allLevels = (x.levels ?? []).some((l) => l === "all");
  const price = formatPrice(locale, x.entry_fee);
  return (fr
    ? [
        `${x.title} est un tournoi de pickleball à ${city}, au Nouveau-Brunswick.`,
        `Il ${ended ? "a eu" : "aura"} lieu ${dates(x, locale)}${time ? `, à partir de ${time}` : ""}.`,
        `Lieu : ${x.venue_name}${court ? ` (${court})` : ""}.`,
        cats.length > 0 && `Catégories : ${join(locale, cats)}.`,
        levels.length > 0 && (allLevels ? "Tous les niveaux sont acceptés." : `Niveaux : ${join(locale, levels)}.`),
        x.is_free ? "L’inscription est gratuite." : price && `Inscription : ${price}.`,
        `Organisation : ${x.organizer_name}.`,
      ]
    : [
        `${x.title} is a pickleball tournament in ${city}, New Brunswick.`,
        `It ${ended ? "took" : "takes"} place ${dates(x, locale)}${time ? `, starting at ${time}` : ""}.`,
        `Venue: ${x.venue_name}${court ? ` (${court})` : ""}.`,
        cats.length > 0 && `Categories: ${join(locale, cats)}.`,
        levels.length > 0 && (allLevels ? "All levels are welcome." : `Levels: ${join(locale, levels)}.`),
        x.is_free ? "Entry is free." : price && `Entry fee: ${price}.`,
        `Organizer: ${x.organizer_name}.`,
      ]
  ).filter(Boolean).join(" ").replace(/\.\.(?=\s|$)/g, ".");
}

/** Meta description: the organizer's summary, completed when it is short or in the other language. */
export function tournamentDescription(x: Tournament, locale: Locale): string {
  const summary = x.summary.trim();
  // a short summary written twice ("fr / en") reads badly in search results
  const otherLang = x.content_lang === "bilingual" ? summary.includes(" / ") && summary.length < 110 : x.content_lang !== locale;
  if (!otherLang && summary.length >= 110) return summary;
  const text = otherLang ? tournamentIntro(x, locale) : `${summary}${/[.!?]$/.test(summary) ? "" : "."} ${tournamentIntro(x, locale)}`;
  return text.length <= 160 ? text : `${text.slice(0, 158).replace(/[\s,;:(–—-]+\S*$/, "")}…`;
}
