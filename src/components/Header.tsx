import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { Logo } from "./Logo";
import { AuthLinks, LangSwitch, SectionNav } from "./HeaderClient";
import { IconPlus } from "./Icons";

export function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {t.nav.skip}
      </a>
      {/* Row 1: logo, language, account */}
      <div className="container-x flex h-14 items-center gap-2 sm:h-16 sm:gap-3">
        <Logo locale={locale} />
        <div className="ml-auto flex items-center gap-1 max-[359px]:gap-0.5 sm:gap-2">
          <LangSwitch locale={locale} />
          <AuthLinks locale={locale} />
          <Link href={`/${locale}/create`} className="btn-primary hidden whitespace-nowrap px-4 py-1.5 md:inline-flex">
            <IconPlus /> {t.nav.create}
          </Link>
          {/* phones: compact "+" (labelled for screen readers) */}
          <Link href={`/${locale}/create`} aria-label={t.nav.create} title={t.nav.create}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-lime md:hidden">
            <IconPlus />
          </Link>
        </div>
      </div>
      {/* Row 2: the four sections — equal tabs on phones, pills on desktop */}
      <nav aria-label="Main" className="container-x -mt-1 flex items-center justify-between gap-0.5 pb-2 md:flex-wrap md:justify-start md:gap-1">
        <SectionNav locale={locale} />
      </nav>
    </header>
  );
}
