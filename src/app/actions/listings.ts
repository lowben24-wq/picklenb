"use server";
import { randomUUID } from "node:crypto";
import { revalidateListing } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { getSession, type Profile } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/security";
import { isCreateKind, isListingType, kindToType, makeSlug, TABLE, type CreateKind } from "@/lib/listings";
import { sniffImage, validateListing, type FieldErrors } from "@/lib/validation";
import { getCities } from "@/lib/queries";
import { coverPath, isCover, isUploadedFile, type Cover } from "@/lib/covers";

export type SaveResult = { ok: false; errors?: FieldErrors; message?: string } | undefined;

const MAX_IMAGE = 2 * 1024 * 1024;
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
type SB = NonNullable<Awaited<ReturnType<typeof getSession>>["sb"]>;

async function uploadImage(sb: SB, userId: string, file: File): Promise<string | "type" | "size" | null> {
  if (file.size > MAX_IMAGE) return "size";
  const buf = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(buf);
  if (!mime) return "type";
  const path = `${userId}/${randomUUID()}.${EXT[mime]}`;
  const { error } = await sb.storage.from("listing-images").upload(path, buf, { contentType: mime, upsert: false });
  if (error) {
    console.error("image upload failed", error.message);
    return null;
  }
  return path;
}

/** Creates or updates a listing. Permissions are enforced by RLS + triggers. */
export async function saveListing(fd: FormData): Promise<SaveResult> {
  const localeRaw = String(fd.get("locale") ?? "en");
  const locale: Locale = isLocale(localeRaw) ? localeRaw : "en";
  const t = getDict(locale);
  const kindRaw = String(fd.get("kind") ?? "");
  if (!isCreateKind(kindRaw)) return { ok: false, message: t.form.errorGeneric };
  const kind: CreateKind = kindRaw;
  const type = kindToType(kind);
  const id = String(fd.get("id") ?? "") || null;
  const intent = fd.get("intent") === "draft" ? "draft" : "submit";

  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in`);
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile || profile.is_suspended) return { ok: false, message: t.form.suspended };
  if (!(await rateLimit("save-listing", 30, 3600, user.id))) return { ok: false, message: t.form.rateLimited };

  const v = validateListing(kind, fd);
  if (!v.ok) return { ok: false, errors: v.errors, message: t.form.fixErrors };
  const row: Record<string, unknown> = { ...v.row };

  // Existing listing (RLS returns it only to its owner or an admin)
  let existing: { id: string; owner_id: string; slug: string; status: string; image_path: string | null; logo_path?: string | null } | null = null;
  if (id) {
    const { data } = await sb.from(TABLE[type]).select("*").eq("id", id).maybeSingle();
    if (!data) return { ok: false, message: t.form.errorGeneric };
    existing = data;
  }
  const { data: isAdmin } = await sb.rpc("is_admin");

  // Images (re-encoded in the browser; validated again here)
  const oldFiles: string[] = [];
  for (const [field, col] of [["image", "image_path"], ["logo", "logo_path"]] as const) {
    if (col === "logo_path" && type !== "club") continue;
    const file = fd.get(field);
    if (file instanceof File && file.size > 0) {
      const res = await uploadImage(sb, user.id, file);
      if (res === "size" || res === "type") return { ok: false, errors: { [field]: res === "size" ? "imageSize" : "imageType" }, message: t.form.fixErrors };
      if (!res) return { ok: false, message: t.form.errorGeneric };
      row[col] = res;
      const prev = existing?.[col as "image_path"];
      if (isUploadedFile(prev)) oldFiles.push(prev);
    } else if (field === "image" && isCover(fd.get("cover"))) {
      row[col] = coverPath(fd.get("cover") as Cover);
      const prev = existing?.image_path;
      if (isUploadedFile(prev)) oldFiles.push(prev);
    } else if (fd.get(`remove_${field}`) === "1") {
      row[col] = null;
      const prev = existing?.[col as "image_path"];
      if (isUploadedFile(prev)) oldFiles.push(prev);
    }
  }

  let saved: { id: string; slug: string; status: string } | null = null;
  if (!existing) {
    const city = (await getCities()).find((c) => c.id === row.city_id);
    row.slug = makeSlug(String(row.title), city?.slug);
    row.owner_id = user.id;
    row.status = intent === "draft" ? "draft" : "pending";
    const { data, error } = await sb.from(TABLE[type]).insert(row).select("id, slug, status").single();
    if (error) {
      console.error("insert failed", error.code, error.message);
      return { ok: false, message: error.code === "42501" ? t.form.suspended : t.form.errorGeneric };
    }
    saved = data;
  } else {
    // Admins edit without changing the moderation status; owners resubmit
    // (the database keeps a published listing live when only minor fields change).
    if (!isAdmin) row.status = intent === "draft" && existing.status === "draft" ? "draft" : "pending";
    const { data, error } = await sb.from(TABLE[type]).update(row).eq("id", existing.id).select("id, slug, status").single();
    if (error) {
      console.error("update failed", error.code, error.message);
      return { ok: false, message: t.form.errorGeneric };
    }
    saved = data;
  }

  if (oldFiles.length) await sb.storage.from("listing-images").remove(oldFiles);

  if (saved.status === "pending" && (!existing || existing.status !== "pending") && user.email) {
    await sendEmail(user.email, t.email.submittedSubject, t.email.submittedBody(String(row.title)), profile.preferred_locale);
  }
  // Tell the moderators (in French: the site is run from New Brunswick).
  if (saved.status === "pending" && (!existing || existing.status !== "pending") && !isAdmin) {
    const fr = getDict("fr").email;
    const city = (await getCities()).find((c) => c.id === row.city_id);
    const isUpdate = Boolean(existing);
    await sendEmail(
      process.env.ADMIN_NOTIFY_EMAIL || site.contactEmail,
      fr.adminNewSubject(fr.adminKinds[kind], isUpdate),
      fr.adminNewBody({
        kind: fr.adminKinds[kind],
        title: String(row.title ?? ""),
        city: city?.name_fr ?? city?.name_en ?? "—",
        author: profile.display_name ?? user.email ?? "—",
        isUpdate,
        url: `${site.url}/fr/admin/listings/${type}/${saved.id}`,
      }),
      "fr",
    );
  }
  revalidateListing(type, saved.slug);

  const flag = saved.status === "pending" ? "submitted" : "saved";
  redirect(isAdmin && existing && existing.owner_id !== user.id ? `/${locale}/admin/listings` : `/${locale}/account?done=${flag}`);
}

/** Owner actions from "My listings": submit draft, cancel, delete. */
export async function listingAction(fd: FormData) {
  const localeRaw = String(fd.get("locale") ?? "en");
  const locale: Locale = isLocale(localeRaw) ? localeRaw : "en";
  const type = String(fd.get("type") ?? "");
  const id = String(fd.get("id") ?? "");
  const op = String(fd.get("op") ?? "");
  if (!isListingType(type) || !id) return;
  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in`);

  const { data: row } = await sb.from(TABLE[type]).select("*").eq("id", id).maybeSingle();
  if (!row || row.owner_id !== user.id) return; // only the owner, from this page

  if (op === "delete") {
    const { error } = await sb.from(TABLE[type]).delete().eq("id", id);
    if (!error) {
      const files = [row.image_path, (row as { logo_path?: string | null }).logo_path].filter(isUploadedFile);
      if (files.length) await sb.storage.from("listing-images").remove(files);
    }
  } else if (op === "cancel") {
    await sb.from(TABLE[type]).update({ status: "cancelled" }).eq("id", id);
  } else if (op === "submit") {
    await sb.from(TABLE[type]).update({ status: "pending" }).eq("id", id);
  }
  revalidateListing(type, row.slug);
  redirect(`/${locale}/account?done=${op === "delete" ? "deleted" : "saved"}`);
}
