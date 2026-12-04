import { site, type Locale } from "@/config/site";

const tag = (l: Locale) => (l === "fr" ? "fr-CA" : "en-CA");

/** Today's date (YYYY-MM-DD) in New Brunswick. */
export function todayNB(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: site.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Formats a date-only value ("2026-06-01") without timezone shifts. */
export function formatDate(locale: Locale, iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(tag(locale), {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...opts,
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatShortDate(locale: Locale, iso: string | null | undefined) {
  return formatDate(locale, iso, { weekday: undefined, month: "short", year: undefined });
}

/** "09:30:00" → "9:30 a.m." / "9 h 30" */
export function formatTime(locale: Locale, t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (locale === "fr") return `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(
    new Date(Date.UTC(2000, 0, 1, h, m)),
  );
}

export function formatPrice(locale: Locale, amount: number | string | null | undefined) {
  if (amount === null || amount === undefined || amount === "") return "";
  const n = Number(amount);
  return new Intl.NumberFormat(tag(locale), {
    style: "currency",
    currency: site.currency,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
}

export function formatDateTime(locale: Locale, iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(tag(locale), {
    timeZone: site.timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** ISO 8601 local date-time with the Moncton offset, for schema.org. */
export function isoInNB(date: string, time?: string | null) {
  const t = (time ?? "00:00").slice(0, 5);
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  // Find the offset Moncton had on that day (ADT -03:00 / AST -04:00).
  const probe = new Date(Date.UTC(y, m - 1, d, hh + 4, mm));
  const part = new Intl.DateTimeFormat("en-US", { timeZone: site.timeZone, timeZoneName: "longOffset" })
    .formatToParts(probe)
    .find((p) => p.type === "timeZoneName")?.value;
  const offset = part?.replace("GMT", "") || "-04:00";
  return `${date}T${t}:00${offset}`;
}

/** Lower-case, accent-free text. Mirrors public.fold() in the database. */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, " ");
}
