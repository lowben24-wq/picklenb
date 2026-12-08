import { NextResponse } from "next/server";
import { getTodoCounts } from "@/lib/admin";
import { getSession } from "@/lib/auth";

/** Number shown on the header's Admin button. Admins with MFA only (checked by the database). */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const { sb, user } = await getSession();
  if (!sb || !user) return NextResponse.json({ admin: false }, { headers });
  const { data: ok } = await sb.rpc("is_admin");
  if (ok !== true) return NextResponse.json({ admin: false }, { headers });
  const c = await getTodoCounts();
  return NextResponse.json({ admin: true, count: c.pending + c.reports }, { headers });
}
