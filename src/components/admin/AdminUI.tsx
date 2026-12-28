import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { formatDate, formatShortDate } from "@/lib/format";
import { cityName, imageUrl, type ListingType } from "@/lib/listings";
import { nextDate, type AdminRow, type TodoCounts } from "@/lib/admin";
import { IconBuilding, IconCheck, IconFlag, IconTrophy, IconUsers } from "../Icons";
import { ActionButton } from "./AdminClient";

const TYPE_ICON = { tournament: IconTrophy, group: IconUsers, club: IconBuilding };

export function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const body = (
    <>
      <p className="text-3xl font-extrabold text-forest">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </>
  );
  return href ? <Link href={href} className="card p-5 hover:border-forest">{body}</Link> : <div className="card p-5">{body}</div>;
}

/** The big "what is waiting" banner: one total, then one tile per kind. */
export function TodoBanner({ counts, locale }: { counts: TodoCounts; locale: Locale }) {
  const t = getDict(locale).admin;
  const total = counts.pending + counts.reports;
  if (!total) {
    return (
      <div className="flex items-center gap-4 rounded-[var(--radius-card)] bg-lime-200 p-6 text-forest">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-lime"><IconCheck className="h-6 w-6" /></span>
        <div><p className="text-xl font-extrabold">{t.allDone}</p><p className="text-sm">{t.allDoneText}</p></div>
      </div>
    );
  }
  const tiles = [
    ...(["tournament", "group", "club"] as ListingType[]).map((k) => ({ key: k as string, n: counts[k], label: t.kinds[k], Icon: TYPE_ICON[k], href: `/${locale}/admin/listings?type=${k}` })),
    { key: "reports", n: counts.reports, label: t.reports, Icon: IconFlag, href: `/${locale}/admin/reports` },
  ];
  return (
    <div className="grid gap-5 rounded-[var(--radius-card)] bg-forest p-5 text-white sm:p-6 md:grid-cols-[auto_1fr] md:items-center md:gap-8">
      <p className="flex items-center gap-4 md:flex-col md:items-start md:gap-0">
        <span className="text-6xl font-extrabold leading-none text-lime">{total}</span>
        <span className="text-sm font-semibold md:mt-2">{t.toHandle(total)}</span>
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map(({ key, n, label, Icon, href }) => (
          <Link key={key} href={href} className={`rounded-xl p-3 ${n ? "bg-lime text-forest hover:bg-lime-200" : "bg-forest-700 text-white/80 hover:text-white"}`}>
            <span className="flex items-center justify-between"><span className="text-2xl font-extrabold">{n}</span><Icon className="h-5 w-5" /></span>
            <span className="mt-1 block text-xs font-semibold">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Thumb({ r, locale }: { r: AdminRow; locale: Locale }) {
  const src = imageUrl(r.image_path);
  const box = "h-14 w-14 shrink-0 overflow-hidden rounded-xl";
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="" loading="lazy" className={`${box} object-cover`} />;
  if (r.start_date) {
    return (
      <span className={`${box} flex flex-col items-center justify-center bg-forest-50 text-forest`} aria-hidden>
        <span className="text-lg font-extrabold leading-none">{Number(r.start_date.slice(8, 10))}</span>
        <span className="mt-0.5 text-[11px] font-semibold uppercase">{formatDate(locale, r.start_date, { weekday: undefined, day: undefined, year: undefined, month: "short" })}</span>
      </span>
    );
  }
  const Icon = TYPE_ICON[r.type];
  return <span className={`${box} flex items-center justify-center bg-forest-50 text-forest`}><Icon className="h-6 w-6" /></span>;
}

const STATUS_CLASS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  published: "bg-lime-200 text-forest",
  rejected: "bg-red-100 text-red-800",
};

/** One listing. `action` adds the quick button; rows must then sit inside a bulkListings form. */
export function ListingRow({ r, locale, action, selectable, showStatus }: { r: AdminRow; locale: Locale; action?: "approve" | "close"; selectable?: boolean; showStatus?: boolean }) {
  const t = getDict(locale);
  const href = `/${locale}/admin/listings/${r.type}/${r.id}`;
  const official = r.kind === "official"; // its sanction must be checked: never approved in one click
  const next = r.status === "pending" ? nextDate(r) : null;
  const waited = r.status === "pending" && r.submitted_at ? Math.floor((Date.now() - Date.parse(r.submitted_at)) / 86_400_000) : 0;
  const dates = r.start_date
    ? `${formatDate(locale, r.start_date, { weekday: undefined, month: "short" })}${r.end_date && r.end_date !== r.start_date ? ` – ${formatShortDate(locale, r.end_date)}` : ""}`
    : "";
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-paper sm:flex-nowrap">
      {selectable && (official
        ? <span className="w-5 shrink-0" />
        : <input type="checkbox" name="ids" value={`${r.type}:${r.id}`} aria-label={r.title} className="h-5 w-5 shrink-0 accent-forest" />)}
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <Thumb r={r} locale={locale} />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-forest">{r.title}</span>
          <span className="block truncate text-sm text-muted">{[dates, cityName(r.city, locale)].filter(Boolean).join(" · ")}</span>
          <span className="mt-1 flex flex-wrap gap-1">
            <span className={official ? "chip-lime" : "chip"}>{r.type === "tournament" ? (official ? t.types.official : t.types.community) : t.types[r.type]}</span>
            {showStatus && <span className={`chip ${STATUS_CLASS[r.status] ?? "bg-gray-100 text-muted"}`}>{t.account.status[r.status]}</span>}
            {next && next.days >= 0 && next.days <= 14 && <span className="chip bg-red-100 text-red-800">{t.admin.urgent(next.days, next.deadline)}</span>}
            {waited >= 2 && <span className="chip bg-amber-100 text-amber-900">{t.admin.waiting(waited)}</span>}
            {r.duplicateOf && <span className="chip bg-amber-100 text-amber-900" title={r.duplicateOf}>{t.admin.duplicate}</span>}
          </span>
        </span>
      </Link>
      {action === "close" && <ActionButton name="close" value={r.id} className="btn-ghost w-full shrink-0 px-4 py-2 sm:w-auto">{t.admin.closeReg}</ActionButton>}
      {action === "approve" && (official
        ? <Link href={href} className="btn-ghost w-full shrink-0 px-4 py-2 sm:w-auto">{t.admin.check}</Link>
        : <ActionButton name="one" value={`${r.type}:${r.id}`} className="btn-primary w-full shrink-0 px-4 py-2 sm:w-auto"><IconCheck /> {t.admin.approveShort}</ActionButton>)}
    </li>
  );
}

export function Notice({ sp, locale }: { sp: Record<string, string | string[] | undefined>; locale: Locale }) {
  const t = getDict(locale).admin;
  const failed = Number(sp.failed) || 0;
  return (
    <>
      {sp.done && <p role="status" className="rounded-xl bg-lime/50 p-3 text-sm font-medium text-forest">{t.done}</p>}
      {failed > 0 && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{t.failed(failed)}</p>}
    </>
  );
}

/** Long periods: one bar per week (labelled with its first day), so bars stay readable. */
function byWeek(data: { day: string; visitors: number }[]) {
  const weeks: { day: string; visitors: number }[] = [];
  data.forEach((d, i) => {
    if (i % 7 === 0) weeks.push({ ...d });
    else weeks[weeks.length - 1].visitors += d.visitors;
  });
  return weeks;
}

/** Visits over time: one series, hover tooltip per bar, table for screen readers. */
export function VisitChart({ data: days, locale, range }: { data: { day: string; visitors: number }[]; locale: Locale; range?: { all: boolean; href: string } }) {
  const t = getDict(locale).admin;
  const weekly = days.length > 92;
  const data = weekly ? byWeek(days) : days;
  const title = weekly ? t.visitsPerWeek : range?.all ? t.visitsPerDayAll : t.visitsPerDay;
  const peak = Math.max(0, ...data.map((d) => d.visitors));
  return (
    <figure className="card p-5">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-bold text-forest">{title}</span>
        {range && (
          <span className="flex gap-1">
            {[{ on: !range.all, href: range.href, label: t.d30 }, { on: range.all, href: `${range.href}?range=all`, label: t.sinceStart }].map((x) => (
              <Link key={x.href} href={x.href} scroll={false} aria-current={x.on ? "true" : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${x.on ? "bg-forest text-white" : "bg-forest-50 text-forest hover:bg-lime-200"}`}>{x.label}</Link>
            ))}
          </span>
        )}
        <span className="text-xs text-muted">{t.peak} : {peak}</span>
      </figcaption>
      <div className="mt-8 flex h-32 items-end border-b border-line" aria-hidden>
        {data.map((d, i) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end justify-center px-px">
            <div className="w-full max-w-6 rounded-t bg-forest-700 group-hover:bg-forest" style={{ height: d.visitors ? `${Math.max(3, (d.visitors / peak) * 100)}%` : 0 }} />
            <span className={`pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-white group-hover:block ${i < data.length / 2 ? "left-0" : "right-0"}`}>
              {formatShortDate(locale, d.day)} · <strong>{d.visitors}</strong>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted" aria-hidden>
        <span>{formatShortDate(locale, data[0]?.day)}</span><span>{formatShortDate(locale, data[data.length - 1]?.day)}</span>
      </div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>{data.map((d) => <tr key={d.day}><th scope="row">{d.day}</th><td>{d.visitors}</td></tr>)}</tbody>
        </table>
      </div>
    </figure>
  );
}
