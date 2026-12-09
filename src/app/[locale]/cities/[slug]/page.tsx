import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site } from "@/config/site";
import { getDict } from "@/i18n";
import Link from "next/link";
import { cityListingCounts, citiesWithPages, getCities, listingsInCity } from "@/lib/queries";
import { cityName } from "@/lib/listings";
import { pageMeta } from "@/lib/seo";
import { CardGrid, ClubCard, GroupCard, TournamentCard } from "@/components/ListingCards";

// City landing pages exist only once a city has enough real listings
// (site.cityPageMinListings). No empty pages generated for SEO.
export const revalidate = 3600;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

async function load(slug: string) {
  const city = (await getCities()).find((c) => c.slug === slug);
  if (!city) return null;
  const count = (await cityListingCounts()).get(city.id) ?? 0;
  if (count < site.cityPageMinListings) return null;
  return city;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const city = await load(slug);
  if (!city) return {};
  const t = getDict(locale);
  const name = cityName(city, locale);
  return pageMeta(locale, `/cities/${slug}`, t.pages.cityTitle(name), t.pages.cityIntro(name));
}

export default async function CityPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const city = await load(slug);
  if (!city) notFound();
  const t = getDict(locale);
  const name = cityName(city, locale);
  const [data, others] = await Promise.all([listingsInCity(city.id), citiesWithPages()]);
  const counts = { tournaments: data.tournaments.length, groups: data.groups.length, clubs: data.clubs.length };
  // same region first, then the most active
  const nearby = others.filter((o) => o.city.id !== city.id)
    .sort((a, b) => Number(b.city.region === city.region) - Number(a.city.region === city.region))
    .slice(0, 8);
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t.pages.cityTitle(name)}</h1>
      <p className="mt-2 text-muted">{t.pages.cityIntro(name)} {t.pages.citySummary(name, t.pages.counts(counts))}</p>
      {data.tournaments.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t.home.upcoming}</h2>
          <CardGrid>{data.tournaments.map((x) => <TournamentCard key={x.id} t={x} locale={locale} />)}</CardGrid>
        </section>
      )}
      {data.groups.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t.nav.groups}</h2>
          <CardGrid>{data.groups.map((g) => <GroupCard key={g.id} g={g} locale={locale} />)}</CardGrid>
        </section>
      )}
      {data.clubs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t.nav.clubs}</h2>
          <CardGrid>{data.clubs.map((c) => <ClubCard key={c.id} c={c} locale={locale} />)}</CardGrid>
        </section>
      )}
      <nav aria-label={t.pages.otherCities} className="mt-12 border-t border-line pt-6">
        <h2 className="text-sm font-semibold text-muted">{t.pages.otherCities}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {nearby.map((o) => (
            <li key={o.city.id}>
              <Link href={`/${locale}/cities/${o.city.slug}`} className="chip px-3 py-1.5 text-sm hover:bg-lime">{cityName(o.city, locale)}</Link>
            </li>
          ))}
          <li>
            <Link href={`/${locale}/cities`} className="chip bg-white px-3 py-1.5 text-sm ring-1 ring-line hover:bg-forest-50">{t.pages.allCities} →</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
