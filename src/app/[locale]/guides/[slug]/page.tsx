import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { guideLabels, guides, type GuideBlock } from "@/content/guides";
import { citiesWithPages, cityListingCounts, getCities, tournamentsInYear } from "@/lib/queries";
import { cityName } from "@/lib/listings";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";

export const revalidate = 3600;
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  if (!isLocale(locale) || !g) return {};
  return pageMeta(locale, `/guides/${slug}`, g[locale].title, g[locale].description);
}

async function CitiesWidget({ locale }: { locale: Locale }) {
  const t = getDict(locale).pages;
  const cities = await citiesWithPages();
  if (!cities.length) return null;
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {cities.map(({ city, counts }) => (
        <li key={city.id}>
          <Link href={`/${locale}/cities/${city.slug}`} className="card block p-3 hover:border-forest">
            <span className="block font-bold text-forest">{cityName(city, locale)}</span>
            <span className="block text-sm text-muted">{t.counts(counts)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function CalendarWidget({ locale, year }: { locale: Locale; year: number }) {
  const t = guideLabels[locale];
  const [rows, cities, counts] = await Promise.all([tournamentsInYear(year), getCities(), cityListingCounts()]);
  if (!rows.length) return <p className="card mt-4 p-6 text-center text-muted">{t.noTournaments}</p>;
  const byMonth = new Map<string, typeof rows>();
  for (const r of rows) {
    const m = r.start_date.slice(0, 7);
    byMonth.set(m, [...(byMonth.get(m) ?? []), r]);
  }
  const hasPage = (id: number) => (counts.get(id) ?? 0) >= site.cityPageMinListings;
  return (
    <div className="mt-4 space-y-6">
      {[...byMonth].map(([m, list]) => (
        <section key={m}>
          <h3 className="text-lg font-bold capitalize">{formatDate(locale, `${m}-15`, { weekday: undefined, day: undefined })}</h3>
          <ul className="mt-2 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
            {list.map((x) => {
              const city = x.city ?? cities.find((c) => c.id === x.city_id);
              return (
                <li key={x.id} className="flex flex-col gap-0.5 p-3 sm:flex-row sm:items-center sm:gap-4">
                  <span className="w-40 shrink-0 text-sm font-semibold text-muted">
                    {formatShortDate(locale, x.start_date)}
                    {x.end_date && x.end_date !== x.start_date ? ` – ${formatShortDate(locale, x.end_date)}` : ""}
                  </span>
                  <Link href={`/${locale}/tournaments/${x.slug}`} className="font-semibold text-forest hover:underline">{x.title}</Link>
                  <span className="text-sm text-muted sm:ml-auto">
                    {city && hasPage(city.id) ? (
                      <Link href={`/${locale}/cities/${city.slug}`} className="hover:text-forest hover:underline">{cityName(city, locale)}</Link>
                    ) : cityName(city, locale)}
                    {x.status === "expired" && <span className="chip ml-2">{t.past}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Block({ b, locale }: { b: GuideBlock; locale: Locale }) {
  return (
    <section className="mt-8">
      {b.h && <h2 className="text-2xl font-bold">{b.h}</h2>}
      {b.p?.map((p, i) => <p key={i} className="mt-3 leading-relaxed"><RichText text={p} locale={locale} /></p>)}
      {b.ul && (
        <ul className="mt-3 list-disc space-y-1.5 pl-6 leading-relaxed marker:text-forest">
          {b.ul.map((x, i) => <li key={i}><RichText text={x} locale={locale} /></li>)}
        </ul>
      )}
      {b.ol && (
        <ol className="mt-3 list-decimal space-y-1.5 pl-6 leading-relaxed marker:font-bold marker:text-forest">
          {b.ol.map((x, i) => <li key={i}><RichText text={x} locale={locale} /></li>)}
        </ol>
      )}
      {b.widget === "cities" && <CitiesWidget locale={locale} />}
      {b.widget === "calendar" && <CalendarWidget locale={locale} year={2027} />}
      {b.after?.map((p, i) => <p key={i} className="mt-3 leading-relaxed"><RichText text={p} locale={locale} /></p>)}
    </section>
  );
}

export default async function GuidePage({ params }: Props) {
  const { locale: l, slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  if (!isLocale(l) || !g) notFound();
  const locale = l as Locale;
  const t = guideLabels[locale];
  const c = g[locale];
  const url = `${site.url}/${locale}/guides/${g.slug}`;
  const others = guides.filter((x) => x.slug !== g.slug);
  const strip = (s: string) => s.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  return (
    <article className="container-x max-w-3xl py-10">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: c.title,
            description: c.description,
            inLanguage: locale === "fr" ? "fr-CA" : "en-CA",
            datePublished: g.published,
            dateModified: g.updated,
            mainEntityOfPage: url,
            image: `${site.url}/og/${locale}`,
            author: { "@type": "Organization", name: site.name, url: site.url },
            publisher: { "@type": "Organization", name: site.name, url: site.url },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t.home, item: `${site.url}/${locale}` },
              { "@type": "ListItem", position: 2, name: t.indexTitle, item: `${site.url}/${locale}/guides` },
              { "@type": "ListItem", position: 3, name: c.title, item: url },
            ],
          },
          ...(c.faq?.length
            ? [{
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: strip(f.a) } })),
              }]
            : []),
        ]}
      />
      <nav aria-label={t.breadcrumb} className="text-sm text-muted">
        <Link href={`/${locale}`} className="hover:text-forest hover:underline">{t.home}</Link>
        <span className="mx-1.5">›</span>
        <Link href={`/${locale}/guides`} className="hover:text-forest hover:underline">{t.indexTitle}</Link>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{c.title}</h1>
      <p className="mt-2 text-sm text-muted">
        {t.updated(formatDate(locale, g.updated, { weekday: undefined }))} · {t.readTime(g.readMin)}
      </p>
      <p className="mt-5 text-lg leading-relaxed text-ink/90"><RichText text={c.intro} locale={locale} /></p>
      {c.blocks.map((b, i) => <Block key={i} b={b} locale={locale} />)}
      {c.faq && c.faq.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.faq}</h2>
          <div className="mt-4 space-y-3">
            {c.faq.map((f, i) => (
              <details key={i} className="card p-4 open:border-forest">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 leading-relaxed text-ink/90"><RichText text={f.a} locale={locale} /></p>
              </details>
            ))}
          </div>
        </section>
      )}
      <section className="mt-12 rounded-[var(--radius-card)] bg-lime p-6">
        <h2 className="text-xl font-bold">{t.ctaTitle}</h2>
        <p className="mt-1 text-forest/80">{t.ctaText}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/${locale}/groups`} className="btn-primary">{t.ctaGroups}</Link>
          <Link href={`/${locale}/tournaments/community`} className="btn-primary">{t.ctaTournaments}</Link>
        </div>
      </section>
      {others.length > 0 && (
        <nav aria-label={t.others} className="mt-10 border-t border-line pt-6">
          <h2 className="text-sm font-semibold text-muted">{t.others}</h2>
          <ul className="mt-3 space-y-2">
            {others.map((o) => (
              <li key={o.slug}><Link href={`/${locale}/guides/${o.slug}`} className="font-semibold text-forest hover:underline">{o[locale].title}</Link></li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
