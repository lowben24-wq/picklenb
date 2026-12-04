import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import type { SearchParams } from "@/lib/params";
import { TournamentList } from "@/components/TournamentList";

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMeta(locale, "/tournaments/community", t.list.communityTitle, t.list.communityIntro);
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <TournamentList locale={locale} kind="community" sp={await searchParams} />;
}
