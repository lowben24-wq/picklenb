"use client";
// Small client-side helpers: submit button, Turnstile widget, share, tracking.
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/env";

export function SubmitButton({
  children,
  pendingText,
  className = "btn-primary",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value} aria-busy={pending}>
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
export const captchaEnabled = Boolean(SITE_KEY);

/** Cloudflare Turnstile. Adds a hidden "captchaToken" field to the form. No-op without a site key. */
export function Turnstile({ locale, resetKey, onToken }: { locale: string; resetKey?: unknown; onToken?: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const idRef = useRef<string | null>(null);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    const el = ref.current;
    const render = () => {
      if (!window.turnstile || idRef.current) return;
      idRef.current = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        language: locale,
        callback: (tk: string) => setToken(tk),
        "expired-callback": () => setToken(""),
      });
    };
    if (window.turnstile) render();
    else {
      const id = "cf-turnstile-script";
      let s = document.getElementById(id) as HTMLScriptElement | null;
      if (!s) {
        s = document.createElement("script");
        s.id = id;
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true;
        document.head.appendChild(s);
      }
      s.addEventListener("load", render);
    }
    return () => {
      if (idRef.current && window.turnstile) window.turnstile.remove(idRef.current);
      idRef.current = null;
    };
  }, [locale]);

  useEffect(() => {
    if (resetKey !== undefined && idRef.current && window.turnstile) {
      window.turnstile.reset(idRef.current);
      setToken("");
    }
  }, [resetKey]);

  useEffect(() => onToken?.(token), [token, onToken]);

  if (!SITE_KEY) return null;
  return (
    <>
      <div ref={ref} className="min-h-[65px]" />
      <input type="hidden" name="captchaToken" value={token} />
    </>
  );
}

export function ShareButtons({ url, title, labels }: { url: string; title: string; labels: { share: string; copied: string; facebook: string } }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={share} className="btn-ghost">
        {copied ? labels.copied : labels.share}
      </button>
      <a
        className="btn-ghost"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {labels.facebook}
      </a>
    </div>
  );
}

type TrackType = "tournament" | "group" | "club";

// Plain fetch to the public RPC: keeps supabase-js out of public pages' JavaScript.
function track(type: TrackType, id: string, event: "view" | "click") {
  if (!isSupabaseConfigured) return;
  void fetch(`${SUPABASE_URL}/rest/v1/rpc/track_listing_event`, {
    method: "POST",
    keepalive: true,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_type: type, p_id: id, p_event: event }),
  }).catch(() => {});
}

/**
 * Anonymous unique-visitor count, at most once per browser per day.
 * Only the date of the last visit is kept in localStorage; the server receives
 * "days since last visit" and stores aggregate counters (no cookie, no IP, no id).
 * Automated browsers (tests, Lighthouse) are not counted.
 */
export function TrackVisit() {
  useEffect(() => {
    if (!isSupabaseConfigured || navigator.webdriver) return;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Moncton" }).format(new Date());
    let last: string | null;
    try {
      last = localStorage.getItem("picklenb:lastVisit");
      if (last === today) return;
      localStorage.setItem("picklenb:lastVisit", today);
    } catch {
      return; // storage blocked: skip rather than count every page
    }
    const gap = last && /^\d{4}-\d{2}-\d{2}$/.test(last)
      ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5)
      : null;
    void fetch(`${SUPABASE_URL}/rest/v1/rpc/track_visit`, {
      method: "POST",
      keepalive: true,
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_gap: gap }),
    }).catch(() => {});
  }, []);
  return null;
}

/** Counts one aggregated, anonymous view per page load (no cookie, no IP stored). */
export function TrackView({ type, id }: { type: TrackType; id: string }) {
  useEffect(() => {
    const key = `v:${type}:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode */
    }
    track(type, id, "view");
  }, [type, id]);
  return null;
}

/** External link (registration, group chat, club site) that counts outbound clicks. */
export function TrackedLink({
  href,
  type,
  id,
  className,
  children,
}: {
  href: string;
  type: TrackType;
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      className={className}
      onClick={() => track(type, id, "click")}
    >
      {children}
    </a>
  );
}
