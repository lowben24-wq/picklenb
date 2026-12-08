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

/** Number of items waiting for the admin (null: not an admin). Only asks the server in a browser that has opened the admin. */
function useAdminCount(signedIn: boolean | null) {
  const pathname = usePathname();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!signedIn) return setCount(null);
    try {
      if (!localStorage.getItem("pnb-admin")) return;
    } catch {
      return;
    }
    let live = true;
    fetch("/api/admin/pending")
      .then((r) => r.json())
      .then((d) => { if (live) setCount(d.admin ? d.count : null); })
      .catch(() => {});
    return () => { live = false; };
  }, [pathname, signedIn]);
  return count;
}

const CountBadge = ({ n, className = "" }: { n: number; className?: string }) =>
  n > 0 ? <span className={`absolute -right-1 -top-1.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-bold leading-5 text-white ${className}`}>{n}</span> : null;

/** Sign in + Create an account, or My account once signed in. */
export function AuthLinks({ locale }: { locale: Locale }) {
  const signedIn = useSignedIn();
  const adminCount = useAdminCount(signedIn);
  const t = getDict(locale);
  if (signedIn === null) return <span className="inline-block w-24" aria-hidden />;
  if (signedIn) {
    return (
      <>
        {adminCount !== null && (
          <Link href={`/${locale}/admin`} className="relative hidden whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold text-forest hover:bg-forest-50 sm:block">
            Admin <CountBadge n={adminCount} />
          </Link>
        )}
        {/* phones: no room for the Admin link, so the badge sits on the account button */}
        <Link href={`/${locale}/account`} className="btn-ghost relative whitespace-nowrap px-3 py-1.5 sm:px-4">
          {t.nav.account}
          {adminCount !== null && <CountBadge n={adminCount} className="sm:hidden" />}
        </Link>
      </>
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
