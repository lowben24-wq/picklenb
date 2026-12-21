import type { Locale } from "@/config/site";
import { autoCover, coverOf, coverSrc, isUploadedFile } from "./covers";
import { SUPABASE_URL } from "./supabase/env";

export type ListingType = "tournament" | "group" | "club";
export type ListingStatus = "draft" | "pending" | "published" | "rejected" | "cancelled" | "expired";
export type CreateKind = "official" | "community" | "group" | "club";
/** Language a listing is written in. */
export type ContentLang = "en" | "fr" | "bilingual";

export const TABLE: Record<ListingType, "tournaments" | "play_groups" | "clubs"> = {
  tournament: "tournaments",
  group: "play_groups",
  club: "clubs",
};

export const isListingType = (v: string): v is ListingType => v === "tournament" || v === "group" || v === "club";
export const isCreateKind = (v: string): v is CreateKind =>
  v === "official" || v === "community" || v === "group" || v === "club";
export const kindToType = (k: CreateKind): ListingType =>
  k === "official" || k === "community" ? "tournament" : k;

// ---- option lists (values stored in the DB; labels live in the i18n files)
export const LEVELS = ["all", "beginner", "2.0-2.5", "3.0", "3.5", "4.0", "4.5", "5.0+"] as const;
export const CATEGORIES = [
  "mens_singles", "womens_singles", "mens_doubles", "womens_doubles", "mixed_doubles", "open_doubles", "other",
] as const;
export const FORMATS = ["round_robin", "single_elimination", "double_elimination", "round_robin_playoffs", "other"] as const;
export const REG_STATUSES = ["open", "full", "closed", "upcoming"] as const;
export const COURT_TYPES = ["indoor", "outdoor", "both"] as const;
export const GROUP_TYPES = ["recreational", "competitive", "beginners", "seniors", "youth", "open"] as const;
export const FREQUENCIES = ["daily", "weekly", "monthly", "occasional", "flexible"] as const;
export const GROUP_LANGS = ["en", "fr", "bilingual"] as const;
export const LANGUAGES = ["en", "fr"] as const;
export const SERVICES = [
  "open_play", "private_lessons", "group_lessons", "leagues", "tournaments",
  "equipment_rental", "court_rental", "youth_programs", "beginner_programs",
] as const;
export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

// ---- row shapes (subset of columns used by the UI)
export interface City {
  id: number;
  slug: string;
  name_en: string;
  name_fr: string;
  region: string | null;
}

interface Envelope {
  id: string;
  owner_id: string;
  slug: string;
  status: ListingStatus;
  content_lang: ContentLang;
  title: string;
  summary: string;
  details: string | null;
  city_id: number;
  image_path: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  verified: boolean;
  rejection_reason: string | null;
  featured_until: string | null;
  submitted_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  city?: City | null;
}

export interface Tournament extends Envelope {
  kind: "official" | "community";
  organizer_name: string;
  venue_name: string;
  venue_address: string;
  start_date: string;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  registration_deadline: string | null;
  court_type: (typeof COURT_TYPES)[number];
  levels: string[];
  categories: string[];
  is_free: boolean;
  entry_fee: number | null;
  registration_status: (typeof REG_STATUSES)[number];
  registration_url: string | null;
  max_participants: number | null;
  format: string | null;
  website_url: string | null;
  facebook_url: string | null;
  prizes: string | null;
  age_categories: string | null;
  dupr_url: string | null;
  sanctioning_body: string | null;
  sanction_proof_url: string | null;
  sanction_verified: boolean;
}

export interface Group extends Envelope {
  levels: string[];
  group_type: string;
  frequency: string;
  group_lang: string;
  is_free: boolean;
  fee: number | null;
  accepts_new_members: boolean;
  join_url: string | null;
  venue_name: string | null;
  venue_address: string | null;
  member_count: number | null;
  players_wanted: number | null;
  usual_days: string[] | null;
  usual_times: string | null;
  court_type: string | null;
  age_range: string | null;
  facebook_url: string | null;
  messenger_url: string | null;
  whatsapp_url: string | null;
  other_url: string | null;
}

export interface Club extends Envelope {
  address: string;
  court_type: string;
  languages: string[];
  levels: string[];
  accepts_new_members: boolean;
  join_url: string | null;
  logo_path: string | null;
  website_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  court_count: number | null;
  schedule: string | null;
  annual_fee: number | null;
  drop_in_fee: number | null;
  affiliation: string | null;
  services: string[] | null;
}

export type AnyListing = Tournament | Group | Club;

// ---- URLs
export const SECTION_PATH: Record<ListingType, string> = {
  tournament: "tournaments",
  group: "groups",
  club: "clubs",
};

export function listingPath(locale: Locale, type: ListingType, slug: string) {
  return `/${locale}/${SECTION_PATH[type]}/${slug}`;
}

/** URL of an uploaded image; null for covers and listings without one. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!isUploadedFile(path) || !SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/listing-images/${path}`;
}

/** What visitors see: the organizer's image, the chosen cover, or an automatic one. */
export function displayImage(path: string | null | undefined, id: string): string {
  return imageUrl(path) ?? coverSrc(coverOf(path) ?? autoCover(id));
}

export function cityName(city: City | null | undefined, locale: Locale) {
  if (!city) return "";
  return locale === "fr" ? city.name_fr : city.name_en;
}

/** URL-safe slug with a short random suffix (slugs never change after creation). */
export function makeSlug(title: string, citySlug?: string) {
  const base = `${title} ${citySlug ?? ""}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)))
    .map((b) => (b % 36).toString(36))
    .join("");
  return `${base || "listing"}-${rand}`;
}
