import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { SearchParams } from "@/lib/params";
import { setSuspended } from "@/app/actions/admin";

type U = { id: string; email: string; display_name: string; role: string; is_suspended: boolean; created_at: string; email_confirmed: boolean; listing_count: number };

export default async function AdminUsers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.replace(/[%_\\]/g, "").slice(0, 80) : "";
  const sb = await createClient();
  const { data } = await sb.rpc("admin_list_users", { p_search: q || null, p_limit: 200 });
  const users = (data ?? []) as U[];
  return (
    <div>
      <form method="get" className="mb-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder={t.admin.searchUsers} className="input" aria-label={t.admin.searchUsers} />
        <button className="btn-ghost">{t.home.search}</button>
      </form>
      <ul className="card divide-y divide-line">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="font-semibold text-forest">
                {u.display_name} {u.role === "admin" && <span className="chip-lime ml-1">admin</span>}
                {u.is_suspended && <span className="chip ml-1 bg-red-100 text-red-800">{t.admin.suspended}</span>}
                {!u.email_confirmed && <span className="chip ml-1 bg-gray-100 text-muted">{t.admin.unconfirmed}</span>}
              </p>
              <p className="truncate text-muted">{u.email} · {t.admin.joined} {formatDateTime(locale, u.created_at)} · {t.admin.listingsCount}: {u.listing_count}</p>
            </div>
            {u.role !== "admin" && (
              <form action={setSuspended}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={u.id} />
                <input type="hidden" name="suspend" value={u.is_suspended ? "0" : "1"} />
                <button className={u.is_suspended ? "btn-ghost" : "btn-danger"}>{u.is_suspended ? t.admin.unsuspend : t.admin.suspend}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
