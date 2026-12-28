"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { resendConfirmation } from "@/app/actions/admin";
import { Turnstile, captchaEnabled } from "../Client";

export type Unconfirmed = { id: string; email: string; display_name: string; detail: string };
type Status = "waiting" | "sending" | "sent" | "confirmed" | "recent" | "limited" | "captcha" | "error";

/**
 * Accounts whose email was never confirmed, with "send again" for one or all.
 * Supabase asks for a fresh anti-bot token per email, so they are sent one by one.
 */
export function ResendConfirmations({ users, locale }: { users: Unconfirmed[]; locale: Locale }) {
  const t = getDict(locale).admin.resend;
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [queue, setQueue] = useState<string[]>([]);
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const busy = useRef(false);
  const onToken = useCallback((tk: string) => setToken(tk), []);

  useEffect(() => {
    const id = queue[0];
    if (!id || busy.current || (captchaEnabled && !token)) return;
    busy.current = true;
    void (async () => {
      setStatus((s) => ({ ...s, [id]: "sending" }));
      let r: Status;
      try {
        r = await resendConfirmation(locale, id, token);
      } catch {
        r = "error";
      }
      // a token works only once
      setToken("");
      setRound((n) => n + 1);
      busy.current = false;
      // limit reached or anti-bot refused: the next ones would fail too
      const stop = r === "limited" || r === "captcha";
      setStatus((s) => {
        const next = { ...s, [id]: r };
        if (stop) for (const q of queue.slice(1)) delete next[q];
        return next;
      });
      setQueue((q) => (stop ? [] : q.slice(1)));
    })();
  }, [queue, token, locale]);

  const add = (ids: string[]) => {
    const fresh = ids.filter((id) => !queue.includes(id));
    setStatus((s) => ({ ...s, ...Object.fromEntries(fresh.map((id) => [id, "waiting" as Status])) }));
    setQueue((q) => [...q, ...fresh]);
  };
  const done = (id: string) => ["sent", "confirmed", "recent"].includes(status[id] ?? "");
  const left = users.filter((u) => !done(u.id) && !queue.includes(u.id)).map((u) => u.id);
  const sent = Object.values(status).filter((s) => s === "sent").length;

  return (
    <section className="card mb-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3">
        <div>
          <h2 className="font-bold text-forest">{t.title(users.length)}</h2>
          <p className="text-sm text-muted">{t.text}</p>
        </div>
        <button type="button" className="btn-primary px-4 py-2" disabled={!left.length || queue.length > 0}
          onClick={() => { if (window.confirm(t.confirmAll(left.length))) add(left); }}>
          {t.all(left.length)}
        </button>
      </div>
      {queue.length > 0 && <div className="px-4 pt-3"><Turnstile locale={locale} resetKey={round} onToken={onToken} /></div>}
      <p role="status" className={sent || queue.length ? "px-4 pt-3 text-sm font-medium text-forest" : "sr-only"}>
        {queue.length ? t.progress(queue.length) : sent ? t.sentCount(sent) : ""}
      </p>
      <ul className="max-h-96 divide-y divide-line overflow-y-auto">
        {users.map((u) => {
          const s = status[u.id];
          return (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-forest">{u.display_name}</p>
                <p className="truncate text-muted">{u.email} · {u.detail}</p>
              </div>
              <div className="flex items-center gap-3">
                {s && <span className={["limited", "captcha", "error"].includes(s) ? "text-red-800" : "text-forest"}>{t.status[s]}</span>}
                {!done(u.id) && (
                  <button type="button" className="btn-ghost px-4 py-2" disabled={queue.includes(u.id)} onClick={() => add([u.id])}>{t.one}</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
