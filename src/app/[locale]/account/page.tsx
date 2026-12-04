import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireUser } from "@/lib/auth";
import { noIndex } from "@/lib/seo";
import { formatDateTime, formatShortDate } from "@/lib/format";
import { listingPath, type ListingStatus, type ListingType } from "@/lib/listings";
import type { SearchParams } from "@/lib/params";
import { listingAction } from "@/app/actions/listings";
import { ConfirmButton } from "@/components/AccountClient";
import { IconPlus } from "@/components/Icons";

export const metadata = noIndex;

type Row = {
  id: string; slug: string; title: string; status: ListingStatus; updated_at: string;
  rejection_reason: string | null; type: ListingType; kind?: string; start_date?: string;
};

const statusStyle: Record<ListingStatus, string> = {
  draft: "bg-gray-100 text-muted",
  pending: "bg-amber-100 text-amber-900",
  published: "bg-lime text-forest",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-muted",
  expired: "bg-gray-100 text-muted",
};

export default async function AccountPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const locale = l as Locale;
  const t = getDict(locale);
  const { sb, user, profile } = await requireUser(locale, `/${locale}/account`);
  const sp = await searchParams;

  const cols = "id, slug, title, status, updated_at, rejection_reason";
  const [tr, gr, cl] = await Promise.all([
    sb.from("tournaments").select(`${cols}, kind, start_date`).eq("owner_id", user.id),
    sb.from("play_groups").select(cols).eq("owner_id", user.id),
    sb.from("clubs").select(cols).eq("owner_id", user.id),
  ]);
  const rows: Row[] = [
    ...(tr.data ?? []).map((r) => ({ ...r, type: "tournament" as const })),
    ...(gr.data ?? []).map((r) => ({ ...r, type: "group" as const })),
    ...(cl.data ?? []).map((r) => ({ ...r, type: "club" as const })),
  ].sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  // Aggregated stats (RLS: only rows for the user's own listings)
  const stats = new Map<string, { views: number; clicks: number }>();
  if (rows.length) {
    const { data } = await sb.from("listing_views").select("listing_id, views, outbound_clicks").in("listing_id", rows.map((r) => r.id));
    for (const v of data ?? []) {
      const s = stats.get(v.listing_id) ?? { views: 0, clicks: 0 };
      s.views += v.views;
      s.clicks += v.outbound_clicks;
      stats.set(v.listing_id, s);
    }
  }

  const done = typeof sp.done === "string" ? sp.done : sp.welcome ? "welcome" : "";
  const banner = { submitted: t.account.submitted, saved: t.account.saved, deleted: t.account.deleted, welcome: t.account.welcome }[done];

  return (
    <div className="container-x max-w-4xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{t.account.title}</h1>
          <p className="mt-1 text-muted">{profile?.display_name} · {user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile?.role === "admin" && <Link href={`/${locale}/admin`} className="btn-ghost">{t.nav.admin}</Link>}
          <Link href={`/${locale}/account/settings`} className="btn-ghost">{t.account.settings}</Link>
          <form action="/auth/signout" method="post">
            <input type="hidden" name="locale" value={locale} />
            <button className="btn-ghost">{t.nav.signOut}</button>
          </form>
        </div>
      </div>

      {banner && <p className="mt-6 rounded-xl bg-lime/50 p-3 text-sm text-forest" role="status">{banner}</p>}
      {profile?.is_suspended && <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-800">{t.account.suspended}</p>}

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-xl font-bold">{t.account.myListings}</h2>
        <Link href={`/${locale}/create`} className="btn-primary"><IconPlus /> {t.account.createNew}</Link>
      </div>

      {rows.length === 0 ? (
        <p className="card mt-4 p-8 text-center text-muted">{t.account.noListings}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {rows.map((r) => {
            const s = stats.get(r.id);
            const typeLabel = r.type === "tournament" ? (r.kind === "official" ? t.types.official : t.types.community) : t.types[r.type];
            return (
              <li key={r.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{typeLabel}{r.start_date ? ` · ${formatShortDate(locale, r.start_date)}` : ""}</p>
                    <p className="mt-0.5 truncate font-bold text-forest">{r.title}</p>
                    <p className="mt-1 text-xs text-muted">
                      {formatDateTime(locale, r.updated_at)}
                      {s ? ` · ${t.account.views(s.views)} · ${t.account.clicks(s.clicks)}` : ""}
                    </p>
                  </div>
                  <span className={`chip ${statusStyle[r.status]}`}>{t.account.status[r.status]}</span>
                </div>
                {r.status === "rejected" && r.rejection_reason && (
                  <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-800"><strong>{t.account.rejectedReason}:</strong> {r.rejection_reason}</p>
                )}
                <form action={listingAction} className="mt-3 flex flex-wrap gap-2">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="type" value={r.type} />
                  <input type="hidden" name="id" value={r.id} />
                  {r.status === "published" && (
                    <Link href={listingPath(locale, r.type, r.slug)} className="btn-ghost px-4 py-1.5">{t.account.view}</Link>
                  )}
                  {r.status !== "expired" && (
                    <Link href={`/${locale}/account/edit/${r.type}/${r.id}`} className="btn-ghost px-4 py-1.5">{t.account.edit}</Link>
                  )}
                  {r.type === "tournament" && (
                    <Link href={`/${locale}/create/${r.kind}?from=${r.id}`} className="btn-ghost px-4 py-1.5">{t.account.duplicate}</Link>
                  )}
                  {r.status === "draft" && (
                    <button name="op" value="submit" className="btn-primary px-4 py-1.5">{t.account.submit}</button>
                  )}
                  {["published", "pending"].includes(r.status) && (
                    <ConfirmButton name="op" value="cancel" message={t.account.confirmCancel} className="btn-ghost px-4 py-1.5">{t.account.cancel}</ConfirmButton>
                  )}
                  <ConfirmButton name="op" value="delete" message={t.account.confirmDelete} className="btn-danger px-4 py-1.5">{t.account.delete}</ConfirmButton>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
