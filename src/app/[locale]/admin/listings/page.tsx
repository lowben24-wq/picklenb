import Link from "next/link";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { cityName, type City, type ListingStatus, type ListingType } from "@/lib/listings";
import { pick, type SearchParams } from "@/lib/params";

const STATUSES = ["pending", "published", "draft", "rejected", "cancelled", "expired", "all"] as const;
type Row = { id: string; title: string; status: ListingStatus; submitted_at: string | null; updated_at: string; kind?: string;
  verified: boolean; sanction_verified?: boolean; city: City | null; type: ListingType };

export default async function AdminListings({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale: l } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  const t = getDict(locale);
  const sp = await searchParams;
  const status = pick(sp, "status", STATUSES) ?? "pending";
  const sb = await createClient();
  const sel = "id, title, status, submitted_at, updated_at, verified, city:cities(id, slug, name_en, name_fr, region)";
  const q = <T,>(b: T) => b;
  const build = (table: "tournaments" | "play_groups" | "clubs", extra = "") => {
    let b = sb.from(table).select(sel + extra).order(status === "pending" ? "submitted_at" : "updated_at", { ascending: status === "pending" }).limit(200);
    if (status !== "all") b = b.eq("status", status);
    return q(b);
  };
  const [tr, gr, cl] = await Promise.all([build("tournaments", ", kind, sanction_verified"), build("play_groups"), build("clubs")]);
  const rows: Row[] = [
    ...((tr.data ?? []) as unknown as Row[]).map((r) => ({ ...r, type: "tournament" as const })),
    ...((gr.data ?? []) as unknown as Row[]).map((r) => ({ ...r, type: "group" as const })),
    ...((cl.data ?? []) as unknown as Row[]).map((r) => ({ ...r, type: "club" as const })),
  ];

  return (
    <div>
      <form className="mb-4 flex items-center gap-2" method="get">
        <label className="text-sm font-semibold" htmlFor="status">{t.admin.filterStatus}</label>
        <select id="status" name="status" defaultValue={status} className="input w-auto">
          {STATUSES.map((s) => <option key={s} value={s}>{s === "all" ? t.admin.all : t.account.status[s]}</option>)}
        </select>
        <button className="btn-ghost">{t.filters.apply}</button>
      </form>
      {sp.done && <p className="mb-4 rounded-xl bg-lime/50 p-3 text-sm text-forest">{t.admin.done}</p>}
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-muted">{status === "pending" ? t.admin.queueEmpty : t.list.empty}</p>
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/${locale}/admin/listings/${r.type}/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-forest-50">
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-muted">
                    {r.type === "tournament" ? (r.kind === "official" ? t.types.official : t.types.community) : t.types[r.type]}
                    {" · "}{cityName(r.city, locale)}
                  </span>
                  <span className="block truncate font-semibold text-forest">{r.title}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-muted">
                  {formatDateTime(locale, r.submitted_at ?? r.updated_at)}
                  <span className="chip">{t.account.status[r.status]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
