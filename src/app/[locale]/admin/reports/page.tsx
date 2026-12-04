import Link from "next/link";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { resolveReport } from "@/app/actions/admin";

export default async function AdminReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale);
  const sb = await createClient();
  const { data } = await sb.from("reports").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(200);
  const reports = data ?? [];
  if (!reports.length) return <p className="card p-8 text-center text-muted">{t.admin.noReports}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {reports.map((r) => (
        <li key={r.id} className="card p-4 text-sm">
          <p className="font-semibold text-forest">{t.report[r.reason as "abusive"]} · {t.types[r.listing_type as "group"]}</p>
          <p className="text-xs text-muted">{formatDateTime(locale, r.created_at)}</p>
          {r.details && <p className="mt-2 whitespace-pre-line">{r.details}</p>}
          <form action={resolveReport} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="id" value={r.id} />
            <Link href={`/${locale}/admin/listings/${r.listing_type}/${r.listing_id}`} className="btn-ghost">{t.admin.openListing}</Link>
            <button name="status" value="resolved" className="btn-primary">{t.admin.resolve}</button>
            <button name="status" value="dismissed" className="btn-ghost">{t.admin.dismiss}</button>
          </form>
        </li>
      ))}
    </ul>
  );
}
