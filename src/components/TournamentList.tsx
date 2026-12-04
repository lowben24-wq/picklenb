import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { CATEGORIES, LEVELS } from "@/lib/listings";
import { getCities, listTournaments } from "@/lib/queries";
import { pageNum, pick } from "@/lib/params";
import { Filters, Pagination } from "./Filters";
import { CardGrid, TournamentCard } from "./ListingCards";
import { EmptyState, ListHeader } from "./ListPage";

export async function TournamentList({
  locale,
  kind,
  sp,
}: {
  locale: Locale;
  kind: "official" | "community";
  sp: Record<string, string | string[] | undefined>;
}) {
  const t = getDict(locale);
  const cities = await getCities();
  const values = {
    city: pick(sp, "city", cities.map((c) => c.slug)),
    level: pick(sp, "level", LEVELS),
    when: pick(sp, "when", ["week", "month", "quarter"]),
    category: pick(sp, "category", CATEGORIES),
    price: pick(sp, "price", ["free", "paid"]),
    court: pick(sp, "court", ["indoor", "outdoor"]),
    open: pick(sp, "open", ["1"]),
  };
  const page = pageNum(sp);
  const data = await listTournaments({ kind, ...values, page });
  const base = `/${locale}/tournaments/${kind}`;
  const o = t.options;

  return (
    <div className="container-x py-10">
      <ListHeader
        locale={locale}
        title={kind === "official" ? t.list.officialTitle : t.list.communityTitle}
        intro={kind === "official" ? t.list.officialIntro : t.list.communityIntro}
        count={data.total}
      />
      <Filters
        locale={locale}
        action={base}
        cities={cities}
        values={values}
        fields={[
          { name: "when", label: t.filters.when, anyLabel: t.filters.anyTime, primary: true,
            options: [["week", t.filters.thisWeek], ["month", t.filters.thisMonth], ["quarter", t.filters.next3Months]] },
          { name: "level", label: t.filters.level, anyLabel: t.filters.anyLevel, primary: true,
            options: LEVELS.filter((l) => l !== "all").map((l) => [l, o.levels[l]]) },
          { name: "category", label: t.filters.category, anyLabel: t.filters.anyCategory,
            options: CATEGORIES.map((c) => [c, o.categories[c]]) },
          { name: "price", label: t.filters.price, anyLabel: t.filters.any,
            options: [["free", t.filters.free], ["paid", t.filters.paid]] },
          { name: "court", label: t.filters.court, anyLabel: t.filters.any,
            options: [["indoor", o.courtType.indoor], ["outdoor", o.courtType.outdoor]] },
          { name: "open", label: t.filters.openOnly, anyLabel: t.filters.any, options: [["1", t.filters.openOnly]] },
        ]}
      />
      <div className="mt-6">
        {data.rows.length ? (
          <CardGrid>{data.rows.map((x) => <TournamentCard key={x.id} t={x} locale={locale} />)}</CardGrid>
        ) : (
          <EmptyState text={Object.values(values).some(Boolean) ? t.list.emptyFiltered : t.home.noUpcoming}>
            <Link href={`/${locale}/create`} className="btn-primary">{t.home.ctaButton}</Link>
          </EmptyState>
        )}
      </div>
      <Pagination locale={locale} page={data.page} pages={data.pages} basePath={base} params={values} />
      <p className="mt-10 text-center text-sm">
        <Link href={`/${locale}/tournaments/past`} className="font-semibold text-forest underline underline-offset-4 hover:text-ink">
          {t.list.pastLink} →
        </Link>
      </p>
    </div>
  );
}
