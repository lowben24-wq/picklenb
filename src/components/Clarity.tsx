"use client";
// Microsoft Clarity (click maps, scroll maps, session recordings).
// Nothing is requested from Microsoft until the visitor accepts, and only the
// public pages below are recorded: never account, admin, sign-in, password or
// search pages. Clarity always masks what is typed in form fields.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { site, type Locale } from "@/config/site";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window { clarity?: ClarityFn }
}

const KEY = "picklenb:clarity";
const OPEN = "picklenb:clarity-choice";
const PUBLIC = /^\/(en|fr)(\/(tournaments|groups|clubs|cities|guides|about|contact|terms|privacy)(\/.*)?)?\/?$/;

const text = {
  en: {
    label: "Cookie choice",
    body: "May we record how you use the site (clicks, scrolling) with Microsoft Clarity? It helps us improve the pages. The site works the same if you decline.",
    yes: "Accept", no: "Decline", more: "Learn more", change: "Change my cookie choice",
  },
  fr: {
    label: "Choix des cookies",
    body: "Acceptez-vous que nous enregistrions votre utilisation du site (clics, défilement) avec Microsoft Clarity ? Cela nous aide à améliorer les pages. Le site fonctionne aussi bien si vous refusez.",
    yes: "Accepter", no: "Refuser", more: "En savoir plus", change: "Modifier mon choix de cookies",
  },
};

function load(id: string) {
  if (window.clarity) return;
  const clarity: ClarityFn = function () {
    // Clarity's own queue format: the raw arguments object
    // eslint-disable-next-line prefer-rest-params
    (clarity.q = clarity.q || []).push(arguments);
  };
  window.clarity = clarity;
  clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${id}`;
  document.head.appendChild(s);
}

function forget() {
  const domain = location.hostname.replace(/^www\./, "");
  for (const name of ["_clck", "_clsk"])
    for (const d of ["", `; domain=${domain}`, `; domain=.${domain}`])
      document.cookie = `${name}=; path=/; max-age=0${d}`;
}

export function Clarity({ locale }: { locale: Locale }) {
  const id = site.clarityId;
  const path = usePathname();
  const [choice, setChoice] = useState<"yes" | "no" | "ask" | null>(null);
  const isPublic = PUBLIC.test(path);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: ask */ }
    setChoice(saved === "yes" || saved === "no" ? saved : "ask");
    const open = () => setChoice("ask");
    // While recording, links to a private page do a full page load, so the
    // recorder is gone before that page is displayed.
    const leave = (e: MouseEvent) => {
      if (!window.clarity || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin || PUBLIC.test(a.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      location.assign(a.href);
    };
    window.addEventListener(OPEN, open);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener(OPEN, open);
      document.removeEventListener("click", leave, true);
    };
  }, []);

  useEffect(() => {
    if (!id || choice !== "yes") return;
    if (isPublic) load(id);
    else if (window.clarity) location.reload(); // reached without a link (back button, form)
  }, [id, choice, isPublic]);

  if (!id || choice !== "ask" || !isPublic) return null;
  const t = text[locale];
  const decide = (v: "yes" | "no") => {
    try { localStorage.setItem(KEY, v); } catch { /* applies to this page only */ }
    setChoice(v);
    if (v === "no") {
      window.clarity?.("consent", false);
      forget();
      if (window.clarity) location.reload(); // unload a recorder accepted earlier
    }
  };
  return (
    <section aria-label={t.label} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-white p-4 shadow-xl sm:p-5">
      <p className="text-sm leading-relaxed">
        {t.body}{" "}
        <Link href={`/${locale}/privacy`} className="font-semibold underline">{t.more}</Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={() => decide("no")}>{t.no}</button>
        <button type="button" className="btn-ghost" onClick={() => decide("yes")}>{t.yes}</button>
      </div>
    </section>
  );
}

/** Shown on the Privacy page, so the choice can be changed at any time. */
export function ClarityChoiceButton({ locale }: { locale: Locale }) {
  if (!site.clarityId) return null;
  return (
    <button type="button" className="btn-ghost mt-8" onClick={() => window.dispatchEvent(new Event(OPEN))}>
      {text[locale].change}
    </button>
  );
}
