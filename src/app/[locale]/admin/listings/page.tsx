import Link from "next/link";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { getAdminListings, getStatusCounts, STATUSES, TYPES } from "@/lib/admin";
import { isListingType } from "@/lib/listings";
import { pick, type SearchParams } from "@/lib/params";
import { bulkListings } from "@/app/actions/admin";
import { BulkBar } from "@/components/admin/AdminClient";
import { ListingRow, Notice } from "@/components/admin/AdminUI";

export default async function AdminListings({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale);
  const sp = await searchParams;
  const status = pick(sp, "status", [...STATUSES, "all"]) ?? "pending";
  const type = pick(sp, "type", TYPES) ?? "";
  const q = typeof sp.q === "string" ? sp.q.replace(/[%_\\]/g, "").trim().slice(0, 80) : "";
  const types = isListingType(type) ? [type] : TYPES;
  const [counts, rows] = await Promise.all([getStatusCounts(types), getAdminListings({ status, types, q })]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const href = (s: string) => `/${locale}/admin/listings?${new URLSearchParams({ status: s, ...(type && { type }), ...(q && { q }) })}`;
  const selectable = rows.filter((r) => r.kind !== "official").length;
  const pending = status === "pending";

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-extrabold">{t.admin.listingsCount}</h2>
      <Notice sp={sp} locale={locale} />
      <nav aria-label={t.admin.filterStatus} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[...STATUSES, "all" as const].map((s) => {
          const n = s === "all" ? total : counts[s];
          const active = s === status;
          return (
            <Link key={s} href={href(s)} aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${active ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:bg-forest-50"}`}>
              {t.admin.tabs[s]}
              <span className={`rounded-full px-1.5 text-xs font-bold ${s === "pending" && n ? "bg-red-600 text-white" : active ? "bg-white/20" : "bg-forest-50 text-forest"}`}>{n}</span>
            </Link>
          );
        })}
      </nav>
      <form method="get" className="flex flex-wrap gap-2">
        <input type="hidden" name="status" value={status} />
        <input name="q" defaultValue={q} placeholder={t.admin.searchListings} aria-label={t.admin.searchListings} className="input min-w-0 flex-1 basis-48" />
        <select name="type" defaultValue={type} aria-label={t.admin.allTypes} className="input w-auto">
          <option value="">{t.admin.allTypes}</option>
          {TYPES.map((k) => <option key={k} value={k}>{t.admin.kinds[k]}</option>)}
        </select>
        <button className="btn-ghost">{t.home.search}</button>
      </form>
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-muted">{pending && !q && !type ? t.admin.queueEmpty : t.list.empty}</p>
      ) : pending ? (
        <form action={bulkListings} className="card overflow-hidden">
          <input type="hidden" name="locale" value={locale} />
          {selectable > 0 && <BulkBar selectAll={t.admin.selectAll} approve={t.admin.approveSelected} total={selectable} />}
          <ul className="divide-y divide-line">
            {rows.map((r) => <ListingRow key={r.id} r={r} locale={locale} action="approve" selectable />)}
          </ul>
        </form>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {rows.map((r) => <ListingRow key={r.id} r={r} locale={locale} showStatus={status === "all"} />)}
        </ul>
      )}
    </div>
  );
}
