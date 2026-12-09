import "server-only";
import { cache } from "react";
import { site } from "@/config/site";
import { publicClient } from "./supabase/public";
import { fold, todayNB } from "./format";
import type { City, Club, Group, Tournament } from "./listings";

// Public read-only queries. They use the anonymous client, so RLS only ever
// returns published listings, and pages stay cacheable.

const SELECT = "*, city:cities(id, slug, name_en, name_fr, region)";

export const getCities = cache(async (): Promise<City[]> => {
  const sb = publicClient();
  if (!sb) return [];
  const { data } = await sb
    .from("cities")
    .select("id, slug, name_en, name_fr, region")
    .eq("is_active", true)
    .order("name_en");
  return (data ?? []) as City[];
});

async function cityIdFromSlug(slug?: string) {
  if (!slug) return undefined;
  const cities = await getCities();
  return cities.find((c) => c.slug === slug)?.id ?? -1;
}

export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pages: number;
}

function paging(page: number) {
  const p = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const from = (p - 1) * site.pageSize;
  return { p, from, to: from + site.pageSize - 1 };
}

function result<T>(data: unknown, count: number | null, p: number): Page<T> {
  const total = count ?? 0;
  return { rows: (data ?? []) as T[], total, page: p, pages: Math.max(1, Math.ceil(total / site.pageSize)) };
}

const empty = <T,>(): Page<T> => ({ rows: [], total: 0, page: 1, pages: 1 });

/** Upcoming = not finished yet (works even before the nightly expiry job runs). */
function notPast(today: string) {
  return `end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`;
}

export interface TournamentFilters {
  kind?: "official" | "community";
  city?: string;
  level?: string;
  when?: string;
  category?: string;
  price?: string;
  court?: string;
  open?: string;
  page?: number;
  limit?: number;
}

export async function listTournaments(f: TournamentFilters): Promise<Page<Tournament>> {
  const sb = publicClient();
  if (!sb) return empty();
  const today = todayNB();
  const { p, from, to } = paging(f.page ?? 1);
  let q = sb.from("tournaments").select(SELECT, { count: "exact" }).eq("status", "published").or(notPast(today));
  if (f.kind) q = q.eq("kind", f.kind);
  const cityId = await cityIdFromSlug(f.city);
  if (cityId !== undefined) q = q.eq("city_id", cityId);
  if (f.level) q = q.overlaps("levels", [f.level, "all"]);
  const horizon = { week: 7, month: 30, quarter: 92 }[f.when ?? ""];
  if (horizon) q = q.lte("start_date", todayNB(horizon));
  if (f.category) q = q.contains("categories", [f.category]);
  if (f.price === "free") q = q.eq("is_free", true);
  if (f.price === "paid") q = q.eq("is_free", false);
  if (f.court === "indoor" || f.court === "outdoor") q = q.in("court_type", [f.court, "both"]);
  if (f.open === "1") q = q.eq("registration_status", "open");
  q = q.order("start_date").order("start_time");
  const { data, count } = f.limit ? await q.limit(f.limit) : await q.range(from, to);
  return result<Tournament>(data, count, p);
}

export interface GroupFilters {
  city?: string;
  level?: string;
  lang?: string;
  frequency?: string;
  price?: string;
  open?: string;
  page?: number;
  limit?: number;
}

export async function listGroups(f: GroupFilters): Promise<Page<Group>> {
  const sb = publicClient();
  if (!sb) return empty();
  const { p, from, to } = paging(f.page ?? 1);
  let q = sb.from("play_groups").select(SELECT, { count: "exact" }).eq("status", "published");
  const cityId = await cityIdFromSlug(f.city);
  if (cityId !== undefined) q = q.eq("city_id", cityId);
  if (f.level) q = q.overlaps("levels", [f.level, "all"]);
  if (f.lang === "en" || f.lang === "fr") q = q.in("group_lang", [f.lang, "bilingual"]);
  if (f.frequency) q = q.eq("frequency", f.frequency);
  if (f.price === "free") q = q.eq("is_free", true);
  if (f.price === "paid") q = q.eq("is_free", false);
  if (f.open === "1") q = q.eq("accepts_new_members", true);
  q = q.order("published_at", { ascending: false });
  const { data, count } = f.limit ? await q.limit(f.limit) : await q.range(from, to);
  return result<Group>(data, count, p);
}

export interface ClubFilters {
  city?: string;
  lang?: string;
  court?: string;
  open?: string;
  level?: string;
  page?: number;
}

export async function listClubs(f: ClubFilters): Promise<Page<Club>> {
  const sb = publicClient();
  if (!sb) return empty();
  const { p, from, to } = paging(f.page ?? 1);
  let q = sb.from("clubs").select(SELECT, { count: "exact" }).eq("status", "published");
  const cityId = await cityIdFromSlug(f.city);
  if (cityId !== undefined) q = q.eq("city_id", cityId);
  if (f.lang === "en" || f.lang === "fr") q = q.contains("languages", [f.lang]);
  if (f.court === "indoor" || f.court === "outdoor") q = q.in("court_type", [f.court, "both"]);
  if (f.open === "1") q = q.eq("accepts_new_members", true);
  if (f.level) q = q.overlaps("levels", [f.level, "all"]);
  q = q.order("verified", { ascending: false }).order("title");
  const { data, count } = await q.range(from, to);
  return result<Club>(data, count, p);
}

export async function getTournament(slug: string) {
  const sb = publicClient();
  if (!sb) return null;
  // expired = past tournaments, kept public for the archive (SEO)
  const { data } = await sb.from("tournaments").select(SELECT).eq("slug", slug).in("status", ["published", "expired"]).maybeSingle();
  return data as Tournament | null;
}
export async function getGroup(slug: string) {
  const sb = publicClient();
  if (!sb) return null;
  const { data } = await sb.from("play_groups").select(SELECT).eq("slug", slug).eq("status", "published").maybeSingle();
  return data as Group | null;
}
export async function getClub(slug: string) {
  const sb = publicClient();
  if (!sb) return null;
  const { data } = await sb.from("clubs").select(SELECT).eq("slug", slug).eq("status", "published").maybeSingle();
  return data as Club | null;
}


/** Keeps letters, digits, spaces and dashes so the text is safe in PostgREST filters. */
export function cleanQuery(q: string | undefined) {
  return (q ?? "").replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export async function searchAll(raw: string) {
  const sb = publicClient();
  const q = cleanQuery(raw);
  if (!sb || q.length < 2) return { tournaments: [] as Tournament[], groups: [] as Group[], clubs: [] as Club[] };
  const cities = await getCities();
  const nq = fold(q);
  const cityIds = cities.filter((c) => fold(c.name_en).includes(nq) || fold(c.name_fr).includes(nq)).map((c) => c.id);
  // search_text is the accent-folded title/summary/organizer/venue, kept up to date by a DB trigger
  const orText = [`search_text.ilike.*${nq}*`, ...(cityIds.length ? [`city_id.in.(${cityIds.join(",")})`] : [])];
  const today = todayNB();
  const [t, g, c] = await Promise.all([
    // one .or() per request: the "not past" condition is applied with a simple date bound
    sb.from("tournaments").select(SELECT).eq("status", "published").gte("start_date", todayNB(-30))
      .or(orText.join(",")).order("start_date").limit(50),
    sb.from("play_groups").select(SELECT).eq("status", "published").or(orText.join(",")).order("published_at", { ascending: false }).limit(24),
    sb.from("clubs").select(SELECT).eq("status", "published").or(orText.join(",")).order("title").limit(24),
  ]);
  return {
    tournaments: ((t.data ?? []) as Tournament[]).filter((x) => (x.end_date ?? x.start_date) >= today).slice(0, 24),
    groups: (g.data ?? []) as Group[],
    clubs: (c.data ?? []) as Club[],
  };
}

/** Past tournaments (finished), newest first. Kept public for SEO. */
export async function listPastTournaments(f: { kind?: "official" | "community"; city?: string; page?: number }): Promise<Page<Tournament>> {
  const sb = publicClient();
  if (!sb) return empty();
  const today = todayNB();
  const { p, from, to } = paging(f.page ?? 1);
  let q = sb.from("tournaments").select(SELECT, { count: "exact" }).in("status", ["published", "expired"])
    .or(`end_date.lt.${today},and(end_date.is.null,start_date.lt.${today})`);
  if (f.kind) q = q.eq("kind", f.kind);
  const cityId = await cityIdFromSlug(f.city);
  if (cityId !== undefined) q = q.eq("city_id", cityId);
  const { data, count } = await q.order("start_date", { ascending: false }).range(from, to);
  return result<Tournament>(data, count, p);
}

/** Number of published listings per city id (for city pages and the sitemap). */
export interface CityCounts { tournaments: number; groups: number; clubs: number; total: number }

/** Published listings per city and type (upcoming tournaments only). */
export const cityTypeCounts = cache(async (): Promise<Map<number, CityCounts>> => {
  const sb = publicClient();
  const counts = new Map<number, CityCounts>();
  if (!sb) return counts;
  const today = todayNB();
  const [t, g, c] = await Promise.all([
    sb.from("tournaments").select("city_id").eq("status", "published").or(notPast(today)),
    sb.from("play_groups").select("city_id").eq("status", "published"),
    sb.from("clubs").select("city_id").eq("status", "published"),
  ]);
  const add = (rows: { city_id: number }[] | null, key: "tournaments" | "groups" | "clubs") => {
    for (const r of rows ?? []) {
      const x = counts.get(r.city_id) ?? { tournaments: 0, groups: 0, clubs: 0, total: 0 };
      x[key]++;
      x.total++;
      counts.set(r.city_id, x);
    }
  };
  add(t.data, "tournaments");
  add(g.data, "groups");
  add(c.data, "clubs");
  return counts;
});

export const cityListingCounts = cache(async (): Promise<Map<number, number>> =>
  new Map([...(await cityTypeCounts())].map(([id, x]) => [id, x.total])),
);

/** Path of a city's page, or undefined when the city does not have one yet. */
export async function cityPageHref(locale: string, cityId: number | null | undefined) {
  if (!cityId) return undefined;
  const n = (await cityListingCounts()).get(cityId) ?? 0;
  const city = (await getCities()).find((c) => c.id === cityId);
  return city && n >= site.cityPageMinListings ? `/${locale}/cities/${city.slug}` : undefined;
}

/** Cities that have their own page (enough real listings), most active first. */
export const citiesWithPages = cache(async () => {
  const [cities, counts] = await Promise.all([getCities(), cityTypeCounts()]);
  return cities
    .map((city) => ({ city, counts: counts.get(city.id) ?? { tournaments: 0, groups: 0, clubs: 0, total: 0 } }))
    .filter((x) => x.counts.total >= site.cityPageMinListings)
    .sort((a, b) => b.counts.total - a.counts.total || a.city.slug.localeCompare(b.city.slug));
});

export async function listingsInCity(cityId: number) {
  const sb = publicClient();
  if (!sb) return { tournaments: [], groups: [], clubs: [] };
  const today = todayNB();
  const [t, g, c] = await Promise.all([
    sb.from("tournaments").select(SELECT).eq("status", "published").eq("city_id", cityId).or(notPast(today)).order("start_date"),
    sb.from("play_groups").select(SELECT).eq("status", "published").eq("city_id", cityId).order("published_at", { ascending: false }),
    sb.from("clubs").select(SELECT).eq("status", "published").eq("city_id", cityId).order("title"),
  ]);
  return {
    tournaments: (t.data ?? []) as Tournament[],
    groups: (g.data ?? []) as Group[],
    clubs: (c.data ?? []) as Club[],
  };
}

/** Every public tournament of a year (upcoming and past), by date. */
export const tournamentsInYear = cache(async (year: number): Promise<Tournament[]> => {
  const sb = publicClient();
  if (!sb) return [];
  const { data } = await sb
    .from("tournaments")
    .select(SELECT)
    .in("status", ["published", "expired"])
    .gte("start_date", `${year}-01-01`)
    .lte("start_date", `${year}-12-31`)
    .order("start_date");
  return (data ?? []) as Tournament[];
});

/** Everything published, for the sitemap. */
export async function allPublishedSlugs() {
  const sb = publicClient();
  if (!sb) return { tournaments: [], groups: [], clubs: [] };
  const [t, g, c] = await Promise.all([
    sb.from("tournaments").select("slug, updated_at").in("status", ["published", "expired"]),
    sb.from("play_groups").select("slug, updated_at").eq("status", "published"),
    sb.from("clubs").select("slug, updated_at").eq("status", "published"),
  ]);
  type R = { slug: string; updated_at: string };
  return { tournaments: (t.data ?? []) as R[], groups: (g.data ?? []) as R[], clubs: (c.data ?? []) as R[] };
}
