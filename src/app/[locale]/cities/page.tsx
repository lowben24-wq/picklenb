import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { citiesWithPages } from "@/lib/queries";
import { cityName } from "@/lib/listings";
import { pageMeta } from "@/lib/seo";
import { IconPin } from "@/components/Icons";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale).pages;
  return pageMeta(locale, "/cities", t.citiesTitle, t.citiesIntro);
}

export default async function CitiesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale).pages;
  const cities = await citiesWithPages();
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t.citiesTitle}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t.citiesIntro}</p>
      {cities.length === 0 ? (
        <p className="card mt-8 p-8 text-center text-muted">{t.citiesEmpty}</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map(({ city, counts }) => (
            <li key={city.id}>
              <Link href={`/${locale}/cities/${city.slug}`} className="card flex items-start gap-3 p-4 hover:border-forest">
                <IconPin className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
                <span>
                  <span className="block font-bold text-forest">{cityName(city, locale)}</span>
                  <span className="block text-sm text-muted">{t.counts(counts)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
