import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site } from "@/config/site";
import { getClub, cityPageHref } from "@/lib/queries";
import { cityName, imageUrl, listingPath } from "@/lib/listings";
import { pageMeta } from "@/lib/seo";
import { listingCrumbs } from "@/lib/crumbs";
import { ClubDetail } from "@/components/ListingDetail";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 300;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const x = await getClub(slug);
  if (!x) return {};
  return pageMeta(locale, `/clubs/${x.slug}`, `${x.title} — Pickleball ${cityName(x.city, locale)}`, x.summary, imageUrl(x.image_path ?? x.logo_path));
}

export default async function Page({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const x = await getClub(slug);
  if (!x) notFound();
  const sameAs = [x.website_url, x.facebook_url, x.instagram_url].filter(Boolean);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsClub",
          name: x.title,
          description: x.summary,
          sport: "Pickleball",
          url: `${site.url}${listingPath(locale, "club", x.slug)}`,
          ...(imageUrl(x.logo_path) ? { logo: imageUrl(x.logo_path) } : {}),
          ...(imageUrl(x.image_path) ? { image: imageUrl(x.image_path) } : {}),
          ...(sameAs.length ? { sameAs } : {}),
          address: {
            "@type": "PostalAddress",
            streetAddress: x.address,
            addressLocality: cityName(x.city, "en"),
            addressRegion: "NB",
            addressCountry: "CA",
          },
          ...(x.contact_email ? { email: x.contact_email } : {}),
          ...(x.contact_phone ? { telephone: x.contact_phone } : {}),
        }}
      />
      <ClubDetail item={x} locale={locale} cityHref={await cityPageHref(locale, x.city_id)} crumbs={await listingCrumbs(locale, "club", x)} />
    </>
  );
}
