import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { isListingType, listingPath, TABLE, type Club, type Group, type Tournament } from "@/lib/listings";
import type { SearchParams } from "@/lib/params";
import { moderateListing } from "@/app/actions/admin";
import { ClubDetail, GroupDetail, TournamentDetail } from "@/components/ListingDetail";
import { ConfirmButton } from "@/components/AccountClient";
import { ReasonBox } from "@/components/admin/AdminClient";
import { getAdminListings, getTodoCounts } from "@/lib/admin";

export default async function AdminListing({ params, searchParams }: { params: Promise<{ locale: string; type: string; id: string }>; searchParams: SearchParams }) {
  const { locale: l, type, id } = await params;
  const locale: Locale = isLocale(l) ? l : "en";
  if (!isListingType(type)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const sb = await createClient();
  const { data: x } = await sb.from(TABLE[type]).select("*, city:cities(id, slug, name_en, name_fr, region)").eq("id", id).maybeSingle();
  if (!x) notFound();
  const { data: owner } = await sb.rpc("admin_user_contact", { p_user: x.owner_id });
  const o = Array.isArray(owner) ? owner[0] : null;
  const isOfficial = type === "tournament" && x.kind === "official";

  const Hidden = () => (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={x.id} />
    </>
  );

  const isPending = x.status === "pending";
  const published = x.status === "published";
  const others = (await getTodoCounts()).pending - (isPending ? 1 : 0);
  const duplicate = isPending && type === "tournament"
    ? (await getAdminListings({ status: "pending", types: ["tournament"] })).find((r) => r.id === x.id)?.duplicateOf
    : undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link href={`/${locale}/admin/listings`} className="text-muted hover:text-forest">← {t.admin.listingsCount}</Link>
        {others > 0 && <span className="chip bg-amber-100 text-amber-900">+{others} {t.admin.waitingWord}</span>}
      </div>
      {sp.error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{sp.error === "reason" ? t.admin.reasonLabel : String(sp.error)}</p>}
      {sp.done && <p className="mt-3 rounded-xl bg-lime/50 p-3 text-sm text-forest" role="status">{t.admin.done}</p>}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <aside className="card flex flex-col gap-4 p-5 text-sm xl:sticky xl:top-32 xl:order-2 xl:self-start">
          <div className="flex flex-col gap-1">
            <p><span className="text-muted">{t.admin.filterStatus} :</span> <strong>{t.account.status[x.status as keyof typeof t.account.status]}</strong></p>
            <p className="break-words"><span className="text-muted">{t.admin.owner} :</span> {o?.display_name} · {o?.email}</p>
            <p><span className="text-muted">{t.admin.submittedAt} :</span> {formatDateTime(locale, x.submitted_at ?? x.created_at)}</p>
            {isOfficial && (
              <p className="mt-2">
                <span className="text-muted">{t.admin.sanctionProof} :</span>{" "}
                <strong>{x.sanctioning_body}</strong> —{" "}
                <a href={x.sanction_proof_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-forest underline">{x.sanction_proof_url}</a>
                {x.sanction_verified ? ` ✓ ${t.card.sanctionVerified}` : ""}
              </p>
            )}
          </div>
          {duplicate && <p className="rounded-xl bg-amber-100 p-3 text-amber-900">{t.admin.duplicateOf} <strong>{duplicate}</strong></p>}

          <form action={moderateListing} className="flex flex-col gap-2">
            <Hidden />
            {!published && (isOfficial ? (
              <>
                <button name="op" value="approve_official" className="btn-primary">{t.admin.approveOfficial}</button>
                <button name="op" value="publish_community" className="btn-ghost">{t.admin.publishAsCommunity}</button>
              </>
            ) : (
              <button name="op" value="approve" className="btn-primary py-3 text-base">{t.admin.approve}</button>
            ))}
            {published && <Link href={listingPath(locale, type, x.slug)} className="btn-primary">{t.admin.openListing}</Link>}
            <Link href={`/${locale}/account/edit/${type}/${x.id}`} className="btn-ghost">{t.admin.editListing}</Link>
            {type !== "tournament" && (x.verified
              ? <button name="op" value="unverify" className="btn-ghost">{t.admin.unverify}</button>
              : <button name="op" value="verify" className="btn-ghost">{t.admin.verify}</button>)}
          </form>

          {x.status !== "rejected" && (
            <form action={moderateListing}>
              <Hidden />
              <ReasonBox key={x.id} open={published ? t.admin.unpublish : t.admin.reject} label={t.admin.reasonLabel} reasons={t.admin.quickReasons}>
                <button name="op" value={published ? "unpublish" : "reject"} className="btn-danger">{published ? t.admin.unpublish : t.admin.reject}</button>
              </ReasonBox>
            </form>
          )}

          <details key={`delete-${x.id}`} className="border-t border-line pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-muted">{t.admin.dangerZone}</summary>
            <form action={moderateListing} className="mt-3">
              <Hidden />
              <ConfirmButton name="op" value="delete" message={t.account.confirmDelete} className="btn-danger w-full">{t.admin.deleteListing}</ConfirmButton>
            </form>
          </details>
        </aside>

        <div className="min-w-0 rounded-[var(--radius-card)] border border-dashed border-line xl:order-1">
          {type === "tournament" ? <TournamentDetail item={x as Tournament} locale={locale} preview liveLinks />
            : type === "group" ? <GroupDetail item={x as Group} locale={locale} preview liveLinks />
            : <ClubDetail item={x as Club} locale={locale} preview liveLinks />}
        </div>
      </div>
    </div>
  );
}
