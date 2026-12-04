import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { pageNum, pick, type SearchParams } from "@/lib/params";
import { getCities, listClubs } from "@/lib/queries";
import { Filters, Pagination } from "@/components/Filters";
import { CardGrid, ClubCard } from "@/components/ListingCards";
import { EmptyState, ListHeader } from "@/components/ListPage";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMeta(locale, "/clubs", t.list.clubsTitle, t.list.clubsIntro);
}

export default async function ClubsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const cities = await getCities();
  const values = {
    city: pick(sp, "city", cities.map((c) => c.slug)),
    lang: pick(sp, "lang", ["en", "fr"]),
    court: pick(sp, "court", ["indoor", "outdoor"]),
    open: pick(sp, "open", ["1"]),
  };
  const data = await listClubs({ ...values, page: pageNum(sp) });
  const base = `/${locale}/clubs`;
  const o = t.options;
  return (
    <div className="container-x py-10">
      <ListHeader locale={locale} title={t.list.clubsTitle} intro={t.list.clubsIntro} count={data.total} />
      <Filters
        locale={locale}
        action={base}
        cities={cities}
        values={values}
        fields={[
          { name: "lang", label: t.filters.language, anyLabel: t.filters.any, primary: true,
            options: [["en", o.languages.en], ["fr", o.languages.fr]] },
          { name: "court", label: t.filters.court, anyLabel: t.filters.any,
            options: [["indoor", o.courtType.indoor], ["outdoor", o.courtType.outdoor]] },
          { name: "open", label: t.filters.newMembers, anyLabel: t.filters.any, options: [["1", t.filters.newMembers]] },
        ]}
      />
      <div className="mt-6">
        {data.rows.length ? (
          <CardGrid>{data.rows.map((c) => <ClubCard key={c.id} c={c} locale={locale} />)}</CardGrid>
        ) : (
          <EmptyState text={Object.values(values).some(Boolean) ? t.list.emptyFiltered : t.list.empty}>
            <Link href={`/${locale}/create/club`} className="btn-primary">{t.home.ctaButton}</Link>
          </EmptyState>
        )}
      </div>
      <Pagination locale={locale} page={data.page} pages={data.pages} basePath={base} params={values} />
    </div>
  );
}
