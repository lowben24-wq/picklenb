import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { pageNum, pick, type SearchParams } from "@/lib/params";
import { getCities, listPastTournaments } from "@/lib/queries";
import { Filters, Pagination } from "@/components/Filters";
import { CardGrid, TournamentCard } from "@/components/ListingCards";
import { EmptyState, ListHeader } from "@/components/ListPage";

// Archive of finished tournaments: tournaments move here automatically once
// their end date (or start date) is past. Kept indexable for SEO.
type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMeta(locale, "/tournaments/past", t.list.pastTitle, t.list.pastIntro);
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const cities = await getCities();
  const values = {
    city: pick(sp, "city", cities.map((c) => c.slug)),
    kind: pick(sp, "kind", ["official", "community"]) as "official" | "community" | undefined,
  };
  const data = await listPastTournaments({ ...values, page: pageNum(sp) });
  const base = `/${locale}/tournaments/past`;
  return (
    <div className="container-x py-10">
      <ListHeader locale={locale} title={t.list.pastTitle} intro={t.list.pastIntro} count={data.total} />
      <Filters
        locale={locale}
        action={base}
        cities={cities}
        values={values}
        fields={[
          { name: "kind", label: t.filters.type, anyLabel: t.filters.any, primary: true,
            options: [["official", t.types.official], ["community", t.types.community]] },
        ]}
      />
      <div className="mt-6">
        {data.rows.length ? (
          <CardGrid>{data.rows.map((x) => <TournamentCard key={x.id} t={x} locale={locale} past />)}</CardGrid>
        ) : (
          <EmptyState text={t.list.pastEmpty}>
            <Link href={`/${locale}/tournaments/official`} className="btn-ghost">{t.list.upcomingLink}</Link>
          </EmptyState>
        )}
      </div>
      <Pagination locale={locale} page={data.page} pages={data.pages} basePath={base} params={values} />
    </div>
  );
}
