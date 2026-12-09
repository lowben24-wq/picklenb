import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site } from "@/config/site";
import { getGroup, cityPageHref } from "@/lib/queries";
import { cityName, imageUrl, listingPath } from "@/lib/listings";
import { JsonLd } from "@/components/JsonLd";
import { pageMeta } from "@/lib/seo";
import { listingCrumbs } from "@/lib/crumbs";
import { GroupDetail } from "@/components/ListingDetail";

export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const x = await getGroup(slug);
  if (!x) return {};
  return pageMeta(locale, `/groups/${x.slug}`, `${x.title} — Pickleball ${cityName(x.city, locale)}`, x.summary, imageUrl(x.image_path));
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const x = await getGroup(slug);
  if (!x) notFound();
  const img = imageUrl(x.image_path);
  // No contact details here: a group's email or phone may belong to a private person.
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsOrganization",
          name: x.title,
          description: x.summary,
          sport: "Pickleball",
          url: `${site.url}${listingPath(locale, "group", x.slug)}`,
          ...(img ? { image: img } : {}),
          areaServed: { "@type": "City", name: cityName(x.city, "en") },
          location: {
            "@type": "Place",
            address: { "@type": "PostalAddress", addressLocality: cityName(x.city, "en"), addressRegion: "NB", addressCountry: "CA" },
          },
        }}
      />
      <GroupDetail item={x} locale={locale} cityHref={await cityPageHref(locale, x.city_id)} crumbs={await listingCrumbs(locale, "group", x)} />
    </>
  );
}
