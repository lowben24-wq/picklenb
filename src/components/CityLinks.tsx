import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { citiesWithPages } from "@/lib/queries";
import { cityName } from "@/lib/listings";
import { IconPin } from "./Icons";

/** Home page: one row of links to the city pages. Hidden until there are at least `min` of them. */
export async function CityLinks({ locale, min = 2, max = 8 }: { locale: Locale; min?: number; max?: number }) {
  const cities = await citiesWithPages();
  if (cities.length < min) return null;
  const t = getDict(locale).pages;
  return (
    <nav aria-label={t.citiesLink} className="container-x mt-6 flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-1 flex items-center gap-1.5 font-semibold text-muted"><IconPin /> {t.byCity}</span>
      {cities.slice(0, max).map(({ city }) => (
        <Link key={city.id} href={`/${locale}/cities/${city.slug}`} className="chip px-3 py-1.5 text-sm hover:bg-lime">
          {cityName(city, locale)}
        </Link>
      ))}
      <Link href={`/${locale}/cities`} className="px-2 py-1.5 font-semibold text-forest underline-offset-4 hover:underline">
        {t.allCities} →
      </Link>
    </nav>
  );
}
