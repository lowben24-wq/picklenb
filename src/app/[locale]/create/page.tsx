import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { pageMeta } from "@/lib/seo";
import { IconBuilding, IconShield, IconTrophy, IconUsers } from "@/components/Icons";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return { ...pageMeta(locale, "/create", t.create.title, t.home.ctaText), robots: { index: false, follow: true } };
}

export default async function CreateChooser({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const choices = [
    { kind: "community", title: t.types.community, text: t.create.communityText, Icon: IconTrophy },
    { kind: "group", title: t.types.group, text: t.create.groupText, Icon: IconUsers },
    { kind: "club", title: t.types.club, text: t.create.clubText, Icon: IconBuilding },
    { kind: "official", title: t.types.official, text: t.create.officialText, Icon: IconShield },
  ];
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold">{t.create.title}</h1>
      <p className="mt-2 text-muted">{t.create.intro}</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {choices.map(({ kind, title, text, Icon }) => (
          <Link key={kind} href={`/${locale}/create/${kind}`} className="card group flex gap-4 p-5 transition-colors hover:border-forest">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-forest">
              <Icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-bold text-forest group-hover:underline">{title}</span>
              <span className="mt-1 block text-sm text-muted">{text}</span>
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">{t.create.signInRequired} {t.create.reviewNote}</p>
    </div>
  );
}
