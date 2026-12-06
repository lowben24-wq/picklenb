"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { getSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { revalidateListing } from "@/lib/revalidate";
import { isListingType, listingPath, TABLE, type ListingType } from "@/lib/listings";

// Every function re-checks admin rights (role + MFA) through the database;
// RLS would block the writes anyway, and triggers write the audit log.

async function adminSession(fd: FormData) {
  const l = String(fd.get("locale") ?? "en");
  const locale: Locale = isLocale(l) ? l : "en";
  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in`);
  const { data: ok } = await sb.rpc("is_admin");
  if (ok !== true) redirect(`/${locale}/mfa`);
  return { sb, user, locale };
}

async function notifyOwner(
  sb: Awaited<ReturnType<typeof adminSession>>["sb"],
  ownerId: string,
  kind: "approved" | "rejected" | "unpublished",
  title: string,
  extra: { url?: string; reason?: string },
) {
  const { data } = await sb.rpc("admin_user_contact", { p_user: ownerId });
  const contact = Array.isArray(data) ? data[0] : null;
  if (!contact?.email) return;
  const locale: Locale = contact.preferred_locale === "fr" ? "fr" : "en";
  const e = getDict(locale).email;
  if (kind === "approved") await sendEmail(contact.email, e.approvedSubject, e.approvedBody(title, extra.url ?? site.url), locale);
  if (kind === "rejected") await sendEmail(contact.email, e.rejectedSubject, e.rejectedBody(title, extra.reason ?? ""), locale);
  if (kind === "unpublished") await sendEmail(contact.email, e.unpublishedSubject, e.unpublishedBody(title, extra.reason ?? ""), locale);
}

export async function moderateListing(fd: FormData) {
  const { sb, locale } = await adminSession(fd);
  const type = String(fd.get("type") ?? "");
  const id = String(fd.get("id") ?? "");
  const op = String(fd.get("op") ?? "");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 1000);
  const back = `/${locale}/admin/listings/${type}/${id}`;
  if (!isListingType(type)) redirect(`/${locale}/admin/listings`);
  const t: ListingType = type;

  const { data: row } = await sb.from(TABLE[t]).select("*").eq("id", id).maybeSingle();
  if (!row) redirect(`/${locale}/admin/listings`);

  let patch: Record<string, unknown> | null = null;
  switch (op) {
    case "approve":
      patch = { status: "published" };
      break;
    case "approve_official":
      patch = { status: "published", sanction_verified: true };
      break;
    case "publish_community":
      patch = { status: "published", kind: "community", sanction_verified: false };
      break;
    case "reject":
    case "unpublish":
      if (!reason) redirect(`${back}?error=reason`);
      patch = { status: "rejected", rejection_reason: reason };
      break;
    case "verify":
      patch = { verified: true };
      break;
    case "unverify":
      patch = { verified: false };
      break;
    case "delete": {
      const { error } = await sb.from(TABLE[t]).delete().eq("id", id);
      if (!error) {
        const files = [row.image_path, row.logo_path].filter(Boolean);
        if (files.length) await sb.storage.from("listing-images").remove(files);
        revalidateListing(t, row.slug);
      }
      redirect(`/${locale}/admin/listings?done=deleted`);
    }
  }
  if (!patch) redirect(back);

  // .select() so a silent "0 rows updated" (RLS, expired MFA session) is caught too.
  const { data: updated, error } = await sb.from(TABLE[t]).update(patch).eq("id", id).select("id");
  if (error || !updated?.length) {
    const msg = error?.message ?? "not saved (session expired? sign in again)";
    console.error("moderation failed", msg);
    redirect(`${back}?error=${encodeURIComponent(msg.slice(0, 80))}`);
  }
  revalidateListing(t, row.slug);

  if (["approve", "approve_official", "publish_community"].includes(op) && row.status !== "published") {
    await notifyOwner(sb, row.owner_id, "approved", row.title, { url: `${site.url}${listingPath(locale, t, row.slug)}` });
  } else if (op === "reject") {
    await notifyOwner(sb, row.owner_id, row.status === "published" ? "unpublished" : "rejected", row.title, { reason });
  } else if (op === "unpublish") {
    await notifyOwner(sb, row.owner_id, "unpublished", row.title, { reason });
  }
  redirect(op.startsWith("approve") || op === "reject" || op === "publish_community" ? `/${locale}/admin/listings?done=1` : `${back}?done=1`);
}

export async function setSuspended(fd: FormData) {
  const { sb, locale } = await adminSession(fd);
  const id = String(fd.get("id") ?? "");
  const suspend = fd.get("suspend") === "1";
  await sb.from("profiles").update({ is_suspended: suspend }).eq("id", id);
  revalidatePath(`/${locale}/admin/users`);
}

export async function resolveReport(fd: FormData) {
  const { sb, user, locale } = await adminSession(fd);
  const id = String(fd.get("id") ?? "");
  const status = fd.get("status") === "dismissed" ? "dismissed" : "resolved";
  await sb.from("reports").update({ status, resolved_by: user.id, resolved_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/${locale}/admin/reports`);
}
