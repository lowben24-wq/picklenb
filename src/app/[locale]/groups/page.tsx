import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { pageNum, pick, type SearchParams } from "@/lib/params";
import { FREQUENCIES, LEVELS } from "@/lib/listings";
import { getCities, listGroups } from "@/lib/queries";
import { Filters, Pagination } from "@/components/Filters";
import { CardGrid, GroupCard } from "@/components/ListingCards";
import { EmptyState, ListHeader } from "@/components/ListPage";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMeta(locale, "/groups", t.list.groupsTitle, t.list.groupsIntro);
}

export default async function GroupsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const cities = await getCities();
  const values = {
    city: pick(sp, "city", cities.map((c) => c.slug)),
    level: pick(sp, "level", LEVELS),
    lang: pick(sp, "lang", ["en", "fr"]),
    frequency: pick(sp, "frequency", FREQUENCIES),
    price: pick(sp, "price", ["free", "paid"]),
    open: pick(sp, "open", ["1"]),
  };
  const data = await listGroups({ ...values, page: pageNum(sp) });
  const base = `/${locale}/groups`;
  const o = t.options;
  return (
    <div className="container-x py-10">
      <ListHeader locale={locale} title={t.list.groupsTitle} intro={t.list.groupsIntro} count={data.total} />
      <Filters
        locale={locale}
        action={base}
        cities={cities}
        values={values}
        fields={[
          { name: "level", label: t.filters.level, anyLabel: t.filters.anyLevel, primary: true,
            options: LEVELS.filter((l) => l !== "all").map((l) => [l, o.levels[l]]) },
          { name: "lang", label: t.filters.language, anyLabel: t.filters.any,
            options: [["en", o.languages.en], ["fr", o.languages.fr]] },
          { name: "frequency", label: t.filters.frequency, anyLabel: t.filters.any,
            options: FREQUENCIES.map((f) => [f, o.frequency[f]]) },
          { name: "price", label: t.filters.price, anyLabel: t.filters.any,
            options: [["free", t.filters.free], ["paid", t.filters.paid]] },
          { name: "open", label: t.filters.newMembers, anyLabel: t.filters.any, options: [["1", t.filters.newMembers]] },
        ]}
      />
      <div className="mt-6">
        {data.rows.length ? (
          <CardGrid>{data.rows.map((g) => <GroupCard key={g.id} g={g} locale={locale} />)}</CardGrid>
        ) : (
          <EmptyState text={Object.values(values).some(Boolean) ? t.list.emptyFiltered : t.home.noGroups}>
            <Link href={`/${locale}/create/group`} className="btn-primary">{t.home.ctaButton}</Link>
          </EmptyState>
        )}
      </div>
      <Pagination locale={locale} page={data.page} pages={data.pages} basePath={base} params={values} />
    </div>
  );
}
