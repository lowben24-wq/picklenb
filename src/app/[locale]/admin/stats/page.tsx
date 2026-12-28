import Link from "next/link";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { listingPath, type ListingType } from "@/lib/listings";
import { Stat } from "@/components/admin/AdminUI";

type Stats = Record<string, number> & {
  top_listings: { type: ListingType; id: string; views: number; clicks: number; title: string; slug: string }[];
};

export default async function AdminStats({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale).admin;
  const sb = await createClient();
  const [{ data }, { data: visits }, { data: allTime }] = await Promise.all([sb.rpc("admin_stats"), sb.rpc("admin_visit_stats"), sb.rpc("admin_all_time_stats")]);
  const s = (data ?? { top_listings: [] }) as Stats;
  const n = (k: string) => s[k] ?? 0;
  const v = (visits ?? {}) as Record<string, number | string | null>;
  const vn = (k: string) => Number(v[k] ?? 0).toLocaleString(locale === "fr" ? "fr-CA" : "en-CA");
  const all = allTime as Record<"visits" | "visitors" | "listing_views" | "listing_clicks", number> | null; // null until migration 0012 is run
  const an = (k: keyof NonNullable<typeof all>) => Number(all?.[k] ?? 0).toLocaleString(locale === "fr" ? "fr-CA" : "en-CA");
  const since = typeof v.since === "string"
    ? new Date(`${v.since}T12:00:00`).toLocaleDateString(locale === "fr" ? "fr-CA" : "en-CA", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <div className="flex flex-col gap-10">
      {all && (
        <section>
          <h2 className="mb-3 text-lg font-bold">{t.allTime}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label={t.allVisits} value={an("visits")} href={`/${locale}/admin?range=all`} />
            <Stat label={t.allVisitors} value={an("visitors")} />
            <Stat label={t.listingViews} value={an("listing_views")} />
            <Stat label={t.outbound} value={an("listing_clicks")} />
          </div>
          <p className="mt-2 text-xs text-muted">{t.allTimeNote}{since && ` ${t.visitorsSince} ${since}.`}</p>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">{t.visitors}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t.visitorsToday} value={vn("visitors_today")} />
          <Stat label={t.visitors7} value={vn("visitors_7d")} />
          <Stat label={t.visitors30} value={vn("visitors_30d")} />
          <Stat label={t.visitorsTotal} value={vn("visitors_total")} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {t.visitorsNote}
          {since && ` ${t.visitorsSince} ${since}.`}
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t.community}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t.pending} value={n("pending_total")} href={`/${locale}/admin/listings`} />
          <Stat label={t.reportsOpen} value={n("reports_open")} href={`/${locale}/admin/reports`} />
          <Stat label={t.usersTotal} value={n("users_total")} href={`/${locale}/admin/users`} />
          <Stat label={t.usersNew7} value={n("users_new_7d")} />
          <Stat label={t.usersNew30} value={n("users_new_30d")} />
          <Stat label={t.created30} value={n("listings_created_30d")} />
          <Stat label={t.official} value={n("official_published")} />
          <Stat label={t.communityT} value={n("community_published")} />
          <Stat label={t.groups} value={n("groups_published")} />
          <Stat label={t.clubs} value={n("clubs_published")} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">{t.listingViews}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={`${t.listingViews} · ${t.today}`} value={n("views_today")} />
          <Stat label={`${t.listingViews} · ${t.d7}`} value={n("views_7d")} />
          <Stat label={`${t.listingViews} · ${t.d30}`} value={n("views_30d")} />
          <Stat label={`${t.outbound} · ${t.d30}`} value={n("clicks_30d")} />
        </div>
        <h3 className="mt-6 mb-2 font-bold">{t.topListings}</h3>
        {s.top_listings?.length ? (
          <ol className="card divide-y divide-line">
            {s.top_listings.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <Link href={listingPath(locale, x.type, x.slug)} className="truncate font-medium text-forest hover:underline">{x.title}</Link>
                <span className="shrink-0 text-muted">{x.views} {t.viewsLabel} · {x.clicks} {t.clicksLabel}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">{t.noData}</p>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold">{t.traffic}</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t.trafficNote}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={site.analyticsLinks.cloudflare} target="_blank" rel="noopener noreferrer" className="btn-primary">{t.openCloudflare}</a>
          <a href={site.analyticsLinks.searchConsole} target="_blank" rel="noopener noreferrer" className="btn-ghost">{t.openSearchConsole}</a>
        </div>
      </section>
    </div>
  );
}
