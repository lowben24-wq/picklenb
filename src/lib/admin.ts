import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import { fold, todayNB } from "./format";
import { TABLE, type City, type ListingStatus, type ListingType } from "./listings";

// Admin read helpers. Every query runs with the signed-in user's session: RLS decides.

export const TYPES: ListingType[] = ["tournament", "group", "club"];
export const STATUSES = ["pending", "published", "expired", "rejected", "cancelled", "draft"] as const;

export interface AdminRow {
  id: string;
  type: ListingType;
  title: string;
  status: ListingStatus;
  slug: string;
  submitted_at: string | null;
  updated_at: string;
  city_id: number;
  city: City | null;
  image_path: string | null;
  kind?: "official" | "community";
  start_date?: string;
  end_date?: string | null;
  registration_deadline?: string | null;
  registration_status?: string;
  /** title of a look-alike tournament (pending rows only) */
  duplicateOf?: string;
}

const COLS = "id, title, status, slug, submitted_at, updated_at, city_id, image_path, city:cities(id, slug, name_en, name_fr, region)";
const TOURNAMENT_COLS = `${COLS}, kind, start_date, end_date, registration_deadline, registration_status`;

async function countRows(sb: SupabaseClient, type: ListingType, status: string) {
  const { count } = await sb.from(TABLE[type]).select("id", { count: "exact", head: true }).eq("status", status);
  return count ?? 0;
}

export interface TodoCounts { tournament: number; group: number; club: number; pending: number; reports: number }

/** What is waiting for the admin (shared by the menu and the page within one request). */
export const getTodoCounts = cache(async (): Promise<TodoCounts> => {
  const sb = await createClient();
  const [tournament, group, club, reports] = await Promise.all([
    ...TYPES.map((t) => countRows(sb, t, "pending")),
    sb.from("reports").select("id", { count: "exact", head: true }).eq("status", "open").then((r) => r.count ?? 0),
  ]);
  return { tournament, group, club, pending: tournament + group + club, reports };
});

export async function getStatusCounts(types: ListingType[]) {
  const sb = await createClient();
  const totals = await Promise.all(
    STATUSES.map(async (s) => (await Promise.all(types.map((t) => countRows(sb, t, s)))).reduce((a, b) => a + b, 0)),
  );
  return Object.fromEntries(STATUSES.map((s, i) => [s, totals[i]])) as Record<(typeof STATUSES)[number], number>;
}

/** Days until a tournament's registration deadline, or its start once the deadline has passed. */
export function nextDate(r: AdminRow): { days: number; deadline: boolean } | null {
  if (!r.start_date) return null;
  const today = todayNB();
  const deadline = !!r.registration_deadline && r.registration_deadline >= today;
  const target = deadline ? r.registration_deadline! : r.start_date;
  return { days: Math.round((Date.parse(target) - Date.parse(today)) / 86_400_000), deadline };
}

export async function getAdminListings({ status, types = TYPES, q }: { status: string; types?: ListingType[]; q?: string }) {
  const sb = await createClient();
  const pending = status === "pending";
  const lists = await Promise.all(
    types.map(async (type) => {
      let b = sb.from(TABLE[type]).select(type === "tournament" ? TOURNAMENT_COLS : COLS)
        .order(pending ? "submitted_at" : "updated_at", { ascending: pending }).limit(200);
      if (status !== "all") b = b.eq("status", status);
      if (q) b = b.ilike("title", `%${q}%`);
      const { data } = await b;
      return ((data ?? []) as unknown as AdminRow[]).map((r): AdminRow => ({ ...r, type }));
    }),
  );
  const rows = lists.flat();
  if (!pending) return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  // Pending: flag look-alikes (same day + same city or title), soonest deadline first.
  if (rows.some((r) => r.type === "tournament")) {
    const { data: others } = await sb.from("tournaments").select("id, title, city_id, start_date")
      .in("status", ["pending", "published"]).gte("start_date", todayNB()).limit(1000);
    for (const r of rows) {
      if (r.type !== "tournament") continue;
      r.duplicateOf = (others ?? []).find((o) => o.id !== r.id && o.start_date === r.start_date
        && (o.city_id === r.city_id || fold(o.title) === fold(r.title)))?.title;
    }
  }
  const urgency = (r: AdminRow) => { const n = nextDate(r); return n && n.days <= 14 ? n.days : 999; };
  return rows.sort((a, b) => urgency(a) - urgency(b) || (a.submitted_at ?? "").localeCompare(b.submitted_at ?? ""));
}

/** Upcoming published tournaments whose registration deadline has passed but are not shown as closed. */
export async function getStaleRegistrations(): Promise<AdminRow[]> {
  const sb = await createClient();
  const { data } = await sb.from("tournaments").select(TOURNAMENT_COLS).eq("status", "published")
    .in("registration_status", ["open", "upcoming"]).lt("registration_deadline", todayNB()).order("start_date").limit(50);
  return ((data ?? []) as unknown as AdminRow[]).map((r) => ({ ...r, type: "tournament" as const }));
}
