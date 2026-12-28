import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { SearchParams } from "@/lib/params";
import { setSuspended } from "@/app/actions/admin";
import { ResendConfirmations, type Unconfirmed } from "@/components/admin/ResendConfirmations";

type U = { id: string; email: string; display_name: string; role: string; is_suspended: boolean; created_at: string; email_confirmed: boolean; listing_count: number };

export default async function AdminUsers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.replace(/[%_\\]/g, "").slice(0, 80) : "";
  const sb = await createClient();
  const [{ data }, { data: waiting }] = await Promise.all([
    sb.rpc("admin_list_users", { p_search: q || null, p_limit: 200 }),
    sb.rpc("admin_unconfirmed_users"),
  ]);
  const users = (data ?? []) as U[];
  // Before migration 0012 is run, fall back to the accounts listed on this page.
  const pending = (waiting ?? users.filter((u) => !u.email_confirmed && !u.is_suspended)) as (Pick<U, "id" | "email" | "display_name" | "created_at"> & { last_sent_at?: string | null })[];
  const unconfirmed: Unconfirmed[] = pending.map((u) => ({
    id: u.id, email: u.email, display_name: u.display_name,
    detail: u.last_sent_at
      ? `${t.admin.resend.lastSent} ${formatDateTime(locale, u.last_sent_at)}`
      : `${t.admin.joined} ${formatDateTime(locale, u.created_at)}`,
  }));
  return (
    <div>
      {!q && unconfirmed.length > 0 && <ResendConfirmations users={unconfirmed} locale={locale} />}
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
