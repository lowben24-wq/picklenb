"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { IconBuilding, IconCalendar, IconCheck, IconFlag, IconMenu, IconTrophy, IconUsers } from "../Icons";

const ICONS = { home: IconBuilding, listings: IconTrophy, reports: IconFlag, users: IconUsers, stats: IconCalendar, audit: IconMenu };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; count?: number };

export function AdminNav({ items, waiting }: { items: NavItem[]; waiting: string }) {
  const pathname = usePathname() ?? "";
  // Tells the public header, in this browser only, to show the Admin shortcut.
  useEffect(() => {
    try { localStorage.setItem("pnb-admin", "1"); } catch {}
  }, []);
  return (
    <nav aria-label="Admin" className="relative -mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:sticky lg:top-32 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
      {items.map((x, i) => {
        const active = i === 0 ? pathname === x.href : pathname.startsWith(x.href);
        const Icon = ICONS[x.icon];
        return (
          <Link key={x.href} href={x.href} aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${active ? "bg-forest text-white" : "text-ink hover:bg-forest-50"}`}>
            <Icon className="h-4 w-4 shrink-0" />
            {x.label}
            {!!x.count && (
              <span className="ml-auto min-w-6 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-xs font-bold text-white">
                {x.count}<span className="sr-only"> {waiting}</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Quick button inside the listings form: disabled while the action runs. */
export function ActionButton({ name, value, className, children }: { name: string; value: string; className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button name={name} value={value} disabled={pending} className={className}>{children}</button>;
}

const boxes = () => [...document.querySelectorAll<HTMLInputElement>("input[name=ids]")];

/** "Select all" + "Approve selection (n)". Reads the checkboxes of the surrounding form. */
export function BulkBar({ selectAll, approve, total }: { selectAll: string; approve: string; total: number }) {
  const [n, setN] = useState(0);
  const { pending } = useFormStatus();
  useEffect(() => {
    const update = () => setN(boxes().filter((b) => b.checked).length);
    update();
    document.addEventListener("change", update);
    return () => document.removeEventListener("change", update);
  }, [total]);
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2">
      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-forest" checked={n > 0 && n === total}
          onChange={(e) => { const on = e.target.checked; boxes().forEach((b) => { b.checked = on; }); setN(on ? total : 0); }} />
        {selectAll}
      </label>
      <button name="op" value="bulk" disabled={!n || pending} className="btn-primary px-4 py-2">
        <IconCheck /> {approve}{n ? ` (${n})` : ""}
      </button>
    </div>
  );
}

/** Reject / unpublish: the reason box opens on demand, with one-tap common reasons. */
export function ReasonBox({ open, label, reasons, children }: { open: string; label: string; reasons: readonly string[]; children: React.ReactNode }) {
  const [text, setText] = useState("");
  return (
    <details>
      <summary className="btn-danger w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden">{open}…</summary>
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex flex-wrap gap-1.5">
          {reasons.map((r) => (
            <button key={r} type="button" onClick={() => setText(r)} className="rounded-xl border border-line px-2.5 py-1 text-left text-xs text-ink hover:bg-forest-50">{r}</button>
          ))}
        </div>
        <label>
          <span className="label">{label}</span>
          <textarea name="reason" required maxLength={1000} rows={3} className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {children}
      </div>
    </details>
  );
}
