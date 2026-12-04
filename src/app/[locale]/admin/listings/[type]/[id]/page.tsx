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

  return (
    <div>
      <Link href={`/${locale}/admin/listings`} className="text-sm text-muted hover:text-forest">← {t.admin.queue}</Link>
      {sp.error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{sp.error === "reason" ? t.admin.reasonLabel : String(sp.error)}</p>}
      {sp.done && <p className="mt-3 rounded-xl bg-lime/50 p-3 text-sm text-forest">{t.admin.done}</p>}

      <div className="card mt-4 grid gap-4 p-5 md:grid-cols-2">
        <div className="text-sm">
          <p><span className="text-muted">{t.admin.filterStatus}:</span> <strong>{t.account.status[x.status as keyof typeof t.account.status]}</strong></p>
          <p><span className="text-muted">{t.admin.owner}:</span> {o?.display_name} · {o?.email}</p>
          <p><span className="text-muted">{t.admin.submittedAt}:</span> {formatDateTime(locale, x.submitted_at ?? x.created_at)}</p>
          {isOfficial && (
            <p className="mt-2">
              <span className="text-muted">{t.admin.sanctionProof}:</span>{" "}
              <strong>{x.sanctioning_body}</strong> —{" "}
              <a href={x.sanction_proof_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-forest underline">{x.sanction_proof_url}</a>
              {x.sanction_verified ? ` ✓ ${t.card.sanctionVerified}` : ""}
            </p>
          )}
          {x.status === "published" && (
            <p className="mt-2"><Link href={listingPath(locale, type, x.slug)} className="text-forest underline">{t.admin.openListing}</Link></p>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <form action={moderateListing} className="flex flex-wrap gap-2">
            <Hidden />
            {x.status !== "published" && (isOfficial ? (
              <>
                <button name="op" value="approve_official" className="btn-primary">{t.admin.approveOfficial}</button>
                <button name="op" value="publish_community" className="btn-ghost">{t.admin.publishAsCommunity}</button>
              </>
            ) : (
              <button name="op" value="approve" className="btn-primary">{t.admin.approve}</button>
            ))}
            {type !== "tournament" && (x.verified
              ? <button name="op" value="unverify" className="btn-ghost">{t.admin.unverify}</button>
              : <button name="op" value="verify" className="btn-ghost">{t.admin.verify}</button>)}
            <Link href={`/${locale}/account/edit/${type}/${x.id}`} className="btn-ghost">{t.admin.editListing}</Link>
            <ConfirmButton name="op" value="delete" message={t.account.confirmDelete} className="btn-danger">{t.admin.deleteListing}</ConfirmButton>
          </form>
          <form action={moderateListing} className="flex flex-col gap-2">
            <Hidden />
            <label>
              <span className="label">{t.admin.reasonLabel}</span>
              <textarea name="reason" required maxLength={1000} rows={2} className="input" />
            </label>
            <div className="flex gap-2">
              {x.status === "published"
                ? <button name="op" value="unpublish" className="btn-danger">{t.admin.unpublish}</button>
                : <button name="op" value="reject" className="btn-danger">{t.admin.reject}</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="-mx-4 mt-6 rounded-[var(--radius-card)] border border-dashed border-line sm:-mx-6">
        {type === "tournament" ? <TournamentDetail item={x as Tournament} locale={locale} preview liveLinks />
          : type === "group" ? <GroupDetail item={x as Group} locale={locale} preview liveLinks />
          : <ClubDetail item={x as Club} locale={locale} preview liveLinks />}
      </div>
    </div>
  );
}
