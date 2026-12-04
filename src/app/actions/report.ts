"use server";
import { publicClient } from "@/lib/supabase/public";
import { rateLimit, verifyTurnstile } from "@/lib/security";

export type ReportState = { status: "idle" | "sent" | "error" | "limited" | "captcha" };

const TYPES = ["tournament", "group", "club"];
const REASONS = ["abusive", "fraudulent", "incorrect", "other"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitReport(_prev: ReportState, fd: FormData): Promise<ReportState> {
  const type = String(fd.get("type") ?? "");
  const id = String(fd.get("id") ?? "");
  const reason = String(fd.get("reason") ?? "");
  const details = String(fd.get("details") ?? "").trim().slice(0, 1000) || null;
  if (!TYPES.includes(type) || !UUID.test(id) || !REASONS.includes(reason)) return { status: "error" };

  if (!(await verifyTurnstile(fd.get("captchaToken") as string | null))) return { status: "captcha" };
  if (!(await rateLimit("report", 5, 3600))) return { status: "limited" };

  const sb = publicClient();
  if (!sb) return { status: "error" };
  const { error } = await sb.from("reports").insert({ listing_type: type, listing_id: id, reason, details });
  if (error) {
    console.error("report insert failed", error.message);
    return { status: "error" };
  }
  return { status: "sent" };
}
