import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getGroup, cityPageHref } from "@/lib/queries";
import { cityName, imageUrl } from "@/lib/listings";
import { pageMeta } from "@/lib/seo";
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
  return <GroupDetail item={x} locale={locale} cityHref={await cityPageHref(locale, x.city_id)} />;
}
