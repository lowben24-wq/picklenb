import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site } from "@/config/site";
import { getDict } from "@/i18n";
import { getTournament, cityPageHref } from "@/lib/queries";
import { cityName, imageUrl, listingPath } from "@/lib/listings";
import { isoInNB, formatShortDate } from "@/lib/format";
import { pageMeta } from "@/lib/seo";
import { listingCrumbs } from "@/lib/crumbs";
import { TournamentDetail } from "@/components/ListingDetail";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const x = await getTournament(slug);
  if (!x) return {};
  const t = getDict(locale);
  const title = `${x.title} — ${cityName(x.city, locale)}, ${formatShortDate(locale, x.start_date)}`;
  return pageMeta(locale, `/tournaments/${x.slug}`, title, x.summary || t.meta.description, imageUrl(x.image_path));
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const x = await getTournament(slug);
  if (!x) notFound();
  const url = `${site.url}${listingPath(locale, "tournament", x.slug)}`;
  const img = imageUrl(x.image_path);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsEvent",
          name: x.title,
          description: x.summary,
          sport: "Pickleball",
          url,
          ...(img ? { image: [img] } : {}),
          startDate: x.start_time ? isoInNB(x.start_date, x.start_time) : x.start_date,
          ...(x.end_date || x.end_time ? { endDate: isoInNB(x.end_date ?? x.start_date, x.end_time) } : {}),
          eventStatus: "https://schema.org/EventScheduled",
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          inLanguage: x.content_lang === "bilingual" ? ["fr-CA", "en-CA"] : x.content_lang === "fr" ? "fr-CA" : "en-CA",
          location: {
            "@type": "Place",
            name: x.venue_name,
            address: {
              "@type": "PostalAddress",
              streetAddress: x.venue_address,
              addressLocality: cityName(x.city, "en"),
              addressRegion: "NB",
              addressCountry: "CA",
            },
          },
          organizer: { "@type": "Organization", name: x.organizer_name, ...(x.website_url ? { url: x.website_url } : {}) },
          offers: {
            "@type": "Offer",
            ...(x.is_free || x.entry_fee != null ? { price: x.is_free ? 0 : Number(x.entry_fee), priceCurrency: "CAD" } : {}),
            url: x.registration_url ?? url,
            availability:
              x.registration_status === "open"
                ? "https://schema.org/InStock"
                : x.registration_status === "upcoming"
                  ? "https://schema.org/PreOrder"
                  : "https://schema.org/SoldOut",
          },
        }}
      />
      <TournamentDetail item={x} locale={locale} cityHref={await cityPageHref(locale, x.city_id)} crumbs={await listingCrumbs(locale, "tournament", x)} />
    </>
  );
}
