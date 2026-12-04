import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { listGroups, listTournaments } from "@/lib/queries";
import { CardGrid, GroupCard, TournamentCard } from "@/components/ListingCards";
import { IconBuilding, IconSearch, IconShield, IconTrophy, IconUsers } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { pageMeta } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return { ...pageMeta(locale, "/", t.meta.title, t.meta.description), title: { absolute: t.meta.title } };
}

export default async function Home({ params }: Props) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const locale = l as Locale;
  const t = getDict(locale);
  const [tournaments, groups] = await Promise.all([
    listTournaments({ limit: 6 }),
    listGroups({ open: "1", limit: 3 }),
  ]);

  const sections = [
    { href: `/${locale}/tournaments/official`, title: t.nav.official, text: t.home.officialText, Icon: IconShield },
    { href: `/${locale}/tournaments/community`, title: t.nav.community, text: t.home.communityText, Icon: IconTrophy },
    { href: `/${locale}/groups`, title: t.nav.groups, text: t.home.groupsText, Icon: IconUsers },
    { href: `/${locale}/clubs`, title: t.nav.clubs, text: t.home.clubsText, Icon: IconBuilding },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          url: `${site.url}/${locale}`,
          inLanguage: locale === "fr" ? "fr-CA" : "en-CA",
          potentialAction: {
            "@type": "SearchAction",
            target: `${site.url}/${locale}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />

      {/* Hero */}
      <section className="bg-forest text-white">
        <div className="container-x py-14 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">{site.slogan}</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">{t.home.heroText}</p>
          <form action={`/${locale}/search`} method="get" role="search" className="mt-8 flex max-w-2xl gap-2 rounded-full bg-white p-1.5 shadow-lg">
            <label htmlFor="q" className="sr-only">{t.home.search}</label>
            <IconSearch className="ml-3 h-5 w-5 shrink-0 self-center text-muted" />
            <input
              id="q"
              name="q"
              type="search"
              required
              minLength={2}
              maxLength={60}
              placeholder={t.home.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent px-1 text-base text-ink placeholder:text-muted focus:outline-none"
            />
            <button type="submit" className="btn-lime px-5">{t.home.search}</button>
          </form>
        </div>
      </section>

      {/* Sections */}
      <section className="container-x -mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map(({ href, title, text, Icon }) => (
          <Link key={href} href={href} className="card group flex gap-3 p-5 transition-colors hover:border-forest">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime text-forest">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-bold text-forest group-hover:underline">{title}</span>
              <span className="mt-0.5 block text-sm text-muted">{text}</span>
            </span>
          </Link>
        ))}
      </section>

      {/* Upcoming tournaments */}
      <section className="container-x mt-16">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold">{t.home.upcoming}</h2>
          <Link href={`/${locale}/tournaments/community`} className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
            {t.home.seeAll}
          </Link>
        </div>
        {tournaments.rows.length ? (
          <CardGrid>
            {tournaments.rows.map((x) => <TournamentCard key={x.id} t={x} locale={locale} />)}
          </CardGrid>
        ) : (
          <p className="card p-8 text-center text-muted">{t.home.noUpcoming}</p>
        )}
      </section>

      {/* Recent groups */}
      <section className="container-x mt-16">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold">{t.home.recentGroups}</h2>
          <Link href={`/${locale}/groups`} className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
            {t.home.seeAll}
          </Link>
        </div>
        {groups.rows.length ? (
          <CardGrid>
            {groups.rows.map((g) => <GroupCard key={g.id} g={g} locale={locale} />)}
          </CardGrid>
        ) : (
          <p className="card p-8 text-center text-muted">{t.home.noGroups}</p>
        )}
      </section>

      {/* Call to action */}
      <section className="container-x mt-16">
        <div className="flex flex-col items-start gap-5 rounded-[var(--radius-card)] bg-lime p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="text-2xl font-bold">{t.home.ctaTitle}</h2>
            <p className="mt-1 text-forest/80">{t.home.ctaText}</p>
          </div>
          <Link href={`/${locale}/create`} className="btn-primary shrink-0 px-6 py-3">{t.home.ctaButton}</Link>
        </div>
      </section>
    </>
  );
}
