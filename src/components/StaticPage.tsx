import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { pages } from "@/content/pages";
import { pageMeta } from "@/lib/seo";
import { ClarityChoiceButton } from "./Clarity";

type Key = keyof typeof pages;
const titleKey = { about: "aboutTitle", contact: "contactTitle", terms: "termsTitle", privacy: "privacyTitle" } as const;

export function staticMeta(key: Key) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = getDict(locale);
    return pageMeta(locale, `/${key}`, t.pages[titleKey[key]], pages[key][locale].intro);
  };
}

export function staticPage(key: Key) {
  return async function StaticPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale: l } = await params;
    if (!isLocale(l)) notFound();
    const locale = l as Locale;
    const t = getDict(locale);
    const c = pages[key][locale];
    return (
      <div className="container-x max-w-3xl py-12">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t.pages[titleKey[key]]}</h1>
        <p className="mt-4 text-lg text-muted">{c.intro}</p>
        {key === "contact" && (
          <a href={`mailto:${site.contactEmail}`} className="btn-primary mt-6">{site.contactEmail}</a>
        )}
        {c.blocks.map((b, i) => (
          <section key={i} className="mt-8">
            {b.h && <h2 className="text-xl font-bold">{b.h}</h2>}
            {b.p.map((p, j) => <p key={j} className="mt-3 leading-relaxed">{p}</p>)}
          </section>
        ))}
        {key === "privacy" && <ClarityChoiceButton locale={locale} />}
      </div>
    );
  };
}
