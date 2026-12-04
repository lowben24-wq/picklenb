import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { cleanQuery, searchAll } from "@/lib/queries";
import type { SearchParams } from "@/lib/params";
import { CardGrid, ClubCard, GroupCard, TournamentCard } from "@/components/ListingCards";
import { EmptyState } from "@/components/ListPage";
import { IconSearch } from "@/components/Icons";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const q = cleanQuery(typeof sp.q === "string" ? sp.q : "");
  const res = await searchAll(q);
  const total = res.tournaments.length + res.groups.length + res.clubs.length;

  return (
    <div className="container-x py-10">
      <form action={`/${locale}/search`} method="get" role="search" className="flex max-w-2xl gap-2 rounded-full border border-line bg-white p-1.5">
        <IconSearch className="ml-3 h-5 w-5 shrink-0 self-center text-muted" />
        <input name="q" type="search" defaultValue={q} minLength={2} maxLength={60} required aria-label={t.home.search}
          placeholder={t.home.searchPlaceholder} className="min-w-0 flex-1 bg-transparent px-1 text-base focus:outline-none" />
        <button className="btn-primary">{t.home.search}</button>
      </form>

      {q.length < 2 ? (
        <p className="mt-8 text-muted">{t.list.searchEmpty}</p>
      ) : (
        <>
          <h1 className="mt-8 text-2xl font-bold">{t.list.searchTitle(q)}</h1>
          <p className="mt-1 text-sm text-muted">{t.list.results(total)}</p>
          {total === 0 && <div className="mt-6"><EmptyState text={t.list.emptyFiltered} /></div>}
          {res.tournaments.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-4 text-lg font-bold">{t.types.tournament}</h2>
              <CardGrid>{res.tournaments.map((x) => <TournamentCard key={x.id} t={x} locale={locale} />)}</CardGrid>
            </section>
          )}
          {res.groups.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-lg font-bold">{t.nav.groups}</h2>
              <CardGrid>{res.groups.map((g) => <GroupCard key={g.id} g={g} locale={locale} />)}</CardGrid>
            </section>
          )}
          {res.clubs.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-lg font-bold">{t.nav.clubs}</h2>
              <CardGrid>{res.clubs.map((c) => <ClubCard key={c.id} c={c} locale={locale} />)}</CardGrid>
            </section>
          )}
        </>
      )}
    </div>
  );
}
