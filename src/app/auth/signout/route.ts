import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// POST only (a GET link could be triggered by prefetching or a third-party page).
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const locale = form.get("locale") === "fr" ? "fr" : "en";
  if (isSupabaseConfigured) {
    const sb = await createClient();
    await sb.auth.signOut();
  }
  return NextResponse.redirect(new URL(`/${locale}`, request.url), { status: 303 });
}
