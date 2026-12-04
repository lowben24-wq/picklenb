import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { publicClient } from "./supabase/public";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function hash(value: string) {
  return createHash("sha256")
    .update(`${process.env.RATE_LIMIT_SALT ?? ""}:${value}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Fixed-window rate limit stored in Postgres (no extra service needed).
 * `subject` is a user id or, by default, the hashed client IP.
 * Fails open if the database is unreachable so legitimate users aren't blocked.
 */
export async function rateLimit(action: string, max: number, windowSeconds: number, subject?: string) {
  const sb = publicClient();
  if (!sb) return true;
  const who = subject ?? (await clientIp());
  const { data, error } = await sb.rpc("check_rate_limit", {
    p_key: `${action}:${hash(who)}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limit check failed", error.message);
    return true;
  }
  return data === true;
}

/** Verifies a Cloudflare Turnstile token. Disabled when no secret is set (local dev). */
export async function verifyTurnstile(token: string | null | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: await clientIp() });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}
