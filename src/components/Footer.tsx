import Link from "next/link";
import { site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { Logo } from "./Logo";

export function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 bg-forest text-white/85">
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo locale={locale} inverted />
          <p className="mt-3 font-semibold text-lime">{site.tagline[locale]}</p>
        </div>
        <nav className="flex flex-col gap-2 text-sm" aria-label="Footer">
          <Link href={`/${locale}/tournaments/official`} className="hover:text-lime">{t.nav.official}</Link>
          <Link href={`/${locale}/tournaments/community`} className="hover:text-lime">{t.nav.community}</Link>
          <Link href={`/${locale}/tournaments/past`} className="hover:text-lime">{t.list.pastLink}</Link>
          <Link href={`/${locale}/groups`} className="hover:text-lime">{t.nav.groups}</Link>
          <Link href={`/${locale}/clubs`} className="hover:text-lime">{t.nav.clubs}</Link>
          <Link href={`/${locale}/cities`} className="hover:text-lime">{t.pages.citiesLink}</Link>
          <Link href={`/${locale}/guides`} className="hover:text-lime">{locale === "fr" ? "Guides pickleball" : "Pickleball guides"}</Link>
        </nav>
        <nav className="flex flex-col gap-2 text-sm" aria-label="Legal">
          <Link href={`/${locale}/about`} className="hover:text-lime">{t.footer.about}</Link>
          <Link href={`/${locale}/contact`} className="hover:text-lime">{t.footer.contact}</Link>
          <Link href={`/${locale}/terms`} className="hover:text-lime">{t.footer.terms}</Link>
          <Link href={`/${locale}/privacy`} className="hover:text-lime">{t.footer.privacy}</Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-white/60 md:flex-row md:justify-between">
          <p>{t.footer.independent}</p>
          <p>© {year} {site.name}. {t.footer.rights}</p>
        </div>
      </div>
    </footer>
  );
}
