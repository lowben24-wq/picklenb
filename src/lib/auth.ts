import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Locale } from "@/config/site";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";

export interface Profile {
  id: string;
  display_name: string;
  city_id: number | null;
  preferred_locale: Locale;
  role: "user" | "admin";
  is_suspended: boolean;
}

/** Only allows same-site relative paths (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback: string): string {
  if (!next || typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\") || next.length > 300) return fallback;
  return next;
}

export async function getSession() {
  await connection(); // per-request: never prerender pages that depend on the session
  if (!isSupabaseConfigured) return { sb: null, user: null } as const;
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  return { sb, user } as const;
}

/** Redirects to sign-in (then back to `back`) when not signed in. */
export async function requireUser(locale: Locale, back: string) {
  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in?next=${encodeURIComponent(back)}`);
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).single();
  return { sb, user, profile: profile as Profile };
}

/** Admin pages: admin role + MFA (aal2). The database enforces the same rule. */
export async function requireAdmin(locale: Locale) {
  const { sb, user, profile } = await requireUser(locale, `/${locale}/admin`);
  if (profile?.role !== "admin" || profile.is_suspended) notFound();
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel !== "aal2") redirect(`/${locale}/mfa`);
  return { sb, user, profile };
}
