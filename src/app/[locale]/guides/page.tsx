import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { guideLabels, guides } from "@/content/guides";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = guideLabels[locale];
  return pageMeta(locale, "/guides", t.indexTitle, t.indexIntro);
}

export default async function GuidesPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = guideLabels[locale];
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t.indexTitle}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t.indexIntro}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/${locale}/guides/${g.slug}`} className="card group flex h-full flex-col p-5 hover:border-forest">
              <span className="text-lg font-bold text-forest group-hover:underline">{g[locale].title}</span>
              <span className="mt-1 text-sm text-muted">{g[locale].description}</span>
              <span className="mt-3 text-xs font-semibold text-muted">{t.readTime(g.readMin)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
