"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { IconUser } from "./Icons";

/**
 * Header auth state is read in the browser so public pages stay static and cacheable.
 * It only checks that a Supabase session cookie exists (a display hint: every
 * private page and action verifies the session on the server). This keeps
 * supabase-js out of the JavaScript of public pages.
 */
function useSignedIn() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    setSignedIn(/(?:^|;\s*)sb-[^=]+-auth-token(?:\.\d+)?=/.test(document.cookie));
  }, [pathname]);
  return signedIn;
}

/** FR | EN segmented switch; the current language is highlighted. */
export function LangSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? `/${locale}`;
  return (
    <div className="flex rounded-full border border-line bg-white p-0.5 text-xs font-bold" role="group" aria-label="Langue / Language">
      {(["fr", "en"] as Locale[]).map((l) => {
        const active = l === locale;
        const href = pathname.replace(/^\/(en|fr)(?=\/|$)/, `/${l}`) || `/${l}`;
        return active ? (
          <span key={l} aria-current="true" className="rounded-full bg-forest px-2 py-1 text-lime sm:px-2.5">
            {l.toUpperCase()}
          </span>
        ) : (
          <Link
            key={l}
            href={href}
            hrefLang={l === "fr" ? "fr-CA" : "en-CA"}
            lang={l}
            onClick={() => {
              document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
            }}
            className="rounded-full px-2 py-1 text-forest hover:bg-forest-50 sm:px-2.5"
            aria-label={l === "fr" ? "Français" : "English"}
          >
            {l.toUpperCase()}
          </Link>
        );
      })}
    </div>
  );
}

/** Sign in + Create an account, or My account once signed in. */
export function AuthLinks({ locale }: { locale: Locale }) {
  const signedIn = useSignedIn();
  const t = getDict(locale);
  if (signedIn === null) return <span className="inline-block w-24" aria-hidden />;
  if (signedIn) {
    return (
      <Link href={`/${locale}/account`} className="btn-ghost whitespace-nowrap px-3 py-1.5 sm:px-4">
        {t.nav.account}
      </Link>
    );
  }
  return (
    <>
      <Link href={`/${locale}/sign-in`} aria-label={t.nav.signIn} title={t.nav.signIn}
        className="inline-flex h-8 w-8 items-center justify-center whitespace-nowrap rounded-full text-forest hover:bg-forest-50 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5 sm:text-sm sm:font-semibold">
        <IconUser className="h-5 w-5 sm:hidden" />
        <span className="hidden sm:inline">{t.nav.signIn}</span>
      </Link>
      <Link href={`/${locale}/sign-up`} className="btn-lime whitespace-nowrap px-2.5 py-1.5 text-xs max-[359px]:px-2 sm:px-4 sm:text-sm">
        <span className="sm:hidden">{t.nav.signUpShort}</span>
        <span className="hidden sm:inline">{t.nav.signUp}</span>
      </Link>
    </>
  );
}

/** Section links; highlights the current section. Phones: 4 equal tabs with short labels. */
export function SectionNav({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? "";
  const t = getDict(locale);
  const links = [
    [`/${locale}/tournaments/official`, t.nav.official, t.nav.officialShort],
    [`/${locale}/tournaments/community`, t.nav.community, t.nav.communityShort],
    [`/${locale}/groups`, t.nav.groups, t.nav.groupsShort],
    [`/${locale}/clubs`, t.nav.clubs, t.nav.clubs],
  ];
  return (
    <>
      {links.map(([href, label, short]) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-1.5 py-1.5 text-center text-[13px] max-[359px]:px-1 max-[359px]:text-xs font-semibold md:px-3 md:text-sm md:font-medium ${
              active ? "bg-forest text-white" : "text-ink hover:bg-forest-50 hover:text-forest"
            }`}
          >
            <span className="md:hidden">{short}</span>
            <span className="hidden md:inline">{label}</span>
          </Link>
        );
      })}
    </>
  );
}
