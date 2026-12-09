import "server-only";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { cityPageHref } from "./queries";
import { cityName, type City, type ListingType } from "./listings";
import type { Crumb } from "@/components/Breadcrumbs";

type Item = { status?: string; kind?: "official" | "community"; city?: City | null; city_id?: number | null };

/** Home › Section › City for a listing page. */
export async function listingCrumbs(locale: Locale, type: ListingType, x: Item): Promise<Crumb[]> {
  const t = getDict(locale);
  const fr = locale === "fr";
  const past = type === "tournament" && x.status === "expired";
  const section: Crumb =
    type === "tournament"
      ? past
        ? { name: t.list.pastLink, href: `/${locale}/tournaments/past` }
        : { name: x.kind === "official" ? t.nav.official : t.nav.community, href: `/${locale}/tournaments/${x.kind ?? "community"}` }
      : type === "group"
        ? { name: fr ? "Groupes" : "Groups", href: `/${locale}/groups` }
        : { name: t.nav.clubs, href: `/${locale}/clubs` };
  const crumbs: Crumb[] = [{ name: fr ? "Accueil" : "Home", href: `/${locale}` }, section];
  if (x.city) {
    const href = (await cityPageHref(locale, x.city_id)) ?? (past ? undefined : `${section.href}?city=${x.city.slug}`);
    if (href) crumbs.push({ name: cityName(x.city, locale), href });
  }
  return crumbs;
}
