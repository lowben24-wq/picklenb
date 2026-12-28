import Link from "next/link";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { getAdminListings, getStaleRegistrations, getTodoCounts } from "@/lib/admin";
import { listingPath, type ListingType } from "@/lib/listings";
import type { SearchParams } from "@/lib/params";
import { bulkListings } from "@/app/actions/admin";
import { ListingRow, Notice, Stat, TodoBanner, VisitChart } from "@/components/admin/AdminUI";

type Top = { type: ListingType; id: string; views: number; clicks: number; title: string | null; slug: string };
const SHOWN = 5;

export default async function AdminHome({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale).admin;
  const sb = await createClient();
  const [sp, counts, pending, stale, { data: stats }, { data: visits }, { data: daily }, { data: allTime }] = await Promise.all([
    searchParams, getTodoCounts(), getAdminListings({ status: "pending" }), getStaleRegistrations(),
    sb.rpc("admin_stats"), sb.rpc("admin_visit_stats"), sb.rpc("admin_visit_daily"), sb.rpc("admin_all_time_stats"),
  ]);
  const s = (stats ?? {}) as Record<string, number>;
  const top = ((stats as { top_listings?: Top[] } | null)?.top_listings ?? []).filter((x) => x.title).slice(0, 5);
  const v = (visits ?? {}) as Record<string, number>;
  // null until migration 0012 is run: the "since the start" option is then hidden
  const history = (allTime as { daily?: { day: string; visitors: number }[] } | null)?.daily;
  const showAll = sp.range === "all" && !!history?.length;
  const chart = (showAll ? history : Array.isArray(daily) ? daily : []) as { day: string; visitors: number }[];
  const published = ["official_published", "community_published", "groups_published", "clubs_published"].reduce((n, k) => n + (s[k] ?? 0), 0);
  const base = `/${locale}/admin`;
  return (
    <div className="flex flex-col gap-8">
      <Notice sp={sp} locale={locale} />
      <TodoBanner counts={counts} locale={locale} />

      {(pending.length > 0 || stale.length > 0) && (
        <form action={bulkListings} className="flex flex-col gap-8">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="back" value="home" />
          {pending.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">{t.pending}</h2>
                <Link href={`${base}/listings`} className="shrink-0 text-sm font-semibold text-forest underline underline-offset-4">{t.seeAll(counts.pending)}</Link>
              </div>
              <ul className="card divide-y divide-line overflow-hidden">
                {pending.slice(0, SHOWN).map((r) => <ListingRow key={r.id} r={r} locale={locale} action="approve" />)}
              </ul>
            </section>
          )}
          {stale.length > 0 && (
            <section>
              <h2 className="text-lg font-bold">{t.staleTitle} ({stale.length})</h2>
              <p className="mb-3 text-sm text-muted">{t.staleText}</p>
              <ul className="card divide-y divide-line overflow-hidden">
                {stale.map((r) => <ListingRow key={r.id} r={r} locale={locale} action="close" />)}
              </ul>
            </section>
          )}
        </form>
      )}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.visitors7d} value={v.visitors_7d ?? 0} href={`${base}/stats`} />
        <Stat label={t.visitors30d} value={v.visitors_30d ?? 0} href={`${base}/stats`} />
        <Stat label={t.publishedTotal} value={published} href={`${base}/listings?status=published`} />
        <Stat label={t.users} value={s.users_total ?? 0} href={`${base}/users`} />
      </section>

      {chart.length > 0 && (
        <VisitChart locale={locale} range={history?.length ? { all: showAll, href: base } : undefined}
          data={chart.map((d) => ({ day: d.day, visitors: Number(d.visitors) }))} />
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">{t.topListings}</h2>
        {top.length ? (
          <ol className="card divide-y divide-line">
            {top.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <Link href={listingPath(locale, x.type, x.slug)} className="truncate font-medium text-forest hover:underline">{x.title}</Link>
                <span className="shrink-0 text-muted">{x.views} {t.viewsLabel} · {x.clicks} {t.clicksLabel}</span>
              </li>
            ))}
          </ol>
        ) : <p className="text-sm text-muted">{t.noData}</p>}
      </section>
    </div>
  );
}
