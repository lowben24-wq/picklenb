import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";

export default async function AdminAudit({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale).admin;
  const sb = await createClient();
  const { data } = await sb.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(300);
  const { data: admins } = await sb.from("profiles").select("id, display_name").eq("role", "admin");
  const name = new Map((admins ?? []).map((a) => [a.id, a.display_name]));
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
          <tr><th className="px-4 py-3">{t.date}</th><th className="px-4 py-3">{t.actor}</th><th className="px-4 py-3">{t.action}</th><th className="px-4 py-3">{t.target}</th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {(data ?? []).map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDateTime(locale, a.created_at)}</td>
              <td className="px-4 py-2.5">{name.get(a.actor_id) ?? a.actor_id?.slice(0, 8)}</td>
              <td className="px-4 py-2.5 font-medium">{a.action}</td>
              <td className="px-4 py-2.5">{a.target_type} · {a.details?.title ?? a.details?.display_name ?? a.target_id?.slice(0, 8)}{a.details?.reason ? ` — ${a.details.reason}` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
