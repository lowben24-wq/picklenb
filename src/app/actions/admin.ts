"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { getSession } from "@/lib/auth";
import { rateLimit } from "@/lib/security";
import { publicClient } from "@/lib/supabase/public";
import { sendEmail } from "@/lib/email";
import { getAdminListings } from "@/lib/admin";
import { revalidateListing } from "@/lib/revalidate";
import { pingIndexNow } from "@/lib/indexnow";
import { isUploadedFile } from "@/lib/covers";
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

/** Refreshes the admin pages and the counters in the menu. */
function refreshAdmin() {
  revalidatePath("/[locale]/admin", "layout");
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
  const { sb, user, locale } = await adminSession(fd);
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
      if (error) redirect(`${back}?error=${encodeURIComponent(error.message.slice(0, 80))}`);
      const files = [row.image_path, row.logo_path].filter(isUploadedFile);
      if (files.length) await sb.storage.from("listing-images").remove(files);
      revalidateListing(t, row.slug);
      refreshAdmin();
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
  refreshAdmin();
  // the public page appeared or disappeared: tell the search engines
  if (patch.status && (patch.status === "published" || row.status === "published")) {
    await pingIndexNow((["fr", "en"] as Locale[]).map((l) => listingPath(l, t, row.slug)));
  }

  if (row.owner_id === user.id) {
    // the admin's own listing: no email to yourself
  } else if (["approve", "approve_official", "publish_community"].includes(op) && row.status !== "published") {
    await notifyOwner(sb, row.owner_id, "approved", row.title, { url: `${site.url}${listingPath(locale, t, row.slug)}` });
  } else if (op === "reject") {
    await notifyOwner(sb, row.owner_id, row.status === "published" ? "unpublished" : "rejected", row.title, { reason });
  } else if (op === "unpublish") {
    await notifyOwner(sb, row.owner_id, "unpublished", row.title, { reason });
  }
  if (row.status === "pending" && patch.status) {
    // straight to the next listing waiting for review
    const next = (await getAdminListings({ status: "pending" }))[0];
    redirect(next ? `/${locale}/admin/listings/${next.type}/${next.id}?done=1` : `/${locale}/admin?done=1`);
  }
  redirect(`${back}?done=1`);
}

/**
 * Quick actions from the lists: approve one ("one"), approve the ticked ones
 * ("op" = bulk + "ids") or close a tournament's registration ("close").
 * Official tournaments are skipped: their sanction is checked on their own page.
 */
export async function bulkListings(fd: FormData) {
  const { sb, user, locale } = await adminSession(fd);
  const to = fd.get("back") === "home" ? `/${locale}/admin` : `/${locale}/admin/listings`;
  let failed = 0;
  const published: string[] = [];

  const close = fd.get("close");
  if (close) {
    const { data } = await sb.from("tournaments").update({ registration_status: "closed" }).eq("id", String(close)).select("slug");
    if (data?.length) revalidateListing("tournament", data[0].slug);
    else failed = 1;
  } else {
    const one = fd.get("one");
    const keys = one ? [String(one)] : fd.get("op") === "bulk" ? [...new Set(fd.getAll("ids").map(String))].slice(0, 600) : [];
    if (!keys.length) redirect(to);
    for (const key of keys) {
      const [type, id] = key.split(":");
      if (!isListingType(type) || !id) {
        failed++;
        continue;
      }
      let q = sb.from(TABLE[type]).update({ status: "published" }).eq("id", id).eq("status", "pending");
      if (type === "tournament") q = q.eq("kind", "community");
      const { data, error } = await q.select("owner_id, title, slug");
      if (error || !data?.length) {
        if (error) console.error("bulk approval failed", error.message);
        failed++;
        continue;
      }
      const row = data[0];
      revalidateListing(type, row.slug);
      published.push(listingPath("fr", type, row.slug), listingPath("en", type, row.slug));
      if (row.owner_id !== user.id) {
        await notifyOwner(sb, row.owner_id, "approved", row.title, { url: `${site.url}${listingPath(locale, type, row.slug)}` });
      }
    }
  }
  refreshAdmin();
  await pingIndexNow(published);
  redirect(failed ? `${to}?failed=${failed}` : `${to}?done=1`);
}

export async function setSuspended(fd: FormData) {
  const { sb, locale } = await adminSession(fd);
  const id = String(fd.get("id") ?? "");
  const suspend = fd.get("suspend") === "1";
  await sb.from("profiles").update({ is_suspended: suspend }).eq("id", id);
  revalidatePath(`/${locale}/admin/users`);
}

/**
 * Sends the sign-up confirmation email again. Only the account id comes from the
 * browser: the address is read from the database, after the admin check.
 */
export async function resendConfirmation(
  l: string, id: string, captchaToken: string,
): Promise<"sent" | "confirmed" | "recent" | "limited" | "captcha" | "error"> {
  const fd = new FormData();
  fd.set("locale", String(l));
  const { sb } = await adminSession(fd);
  const { data } = await sb.rpc("admin_user_contact", { p_user: String(id) });
  const contact = Array.isArray(data) ? data[0] : null;
  if (!contact?.email) return "error";
  const { data: found } = await sb.rpc("admin_list_users", { p_search: contact.email, p_limit: 500 });
  const account = ((found ?? []) as { id: string; email_confirmed: boolean }[]).find((u) => u.id === id);
  if (!account) return "error";
  if (account.email_confirmed) return "confirmed";
  if (!(await rateLimit("resend-confirm", 3, 86_400, id))) return "recent";

  const locale: Locale = contact.preferred_locale === "fr" ? "fr" : "en";
  // cookie-less client: the admin's own session is not involved
  const auth = publicClient()?.auth;
  if (!auth) return "error";
  const { error } = await auth.resend({
    type: "signup",
    email: contact.email,
    options: {
      emailRedirectTo: `${site.url}/auth/confirm?next=${encodeURIComponent(`/${locale}/account?welcome=1`)}`,
      captchaToken: String(captchaToken ?? "") || undefined,
    },
  });
  if (!error) return "sent";
  console.error("resend confirmation failed", error.code, error.status);
  if (error.code?.startsWith("captcha")) return "captcha";
  if (error.status === 429 || error.code?.includes("rate_limit")) return "limited";
  return "error";
}

export async function resolveReport(fd: FormData) {
  const { sb, user } = await adminSession(fd);
  const id = String(fd.get("id") ?? "");
  const status = fd.get("status") === "dismissed" ? "dismissed" : "resolved";
  await sb.from("reports").update({ status, resolved_by: user.id, resolved_at: new Date().toISOString() }).eq("id", id);
  refreshAdmin();
}
