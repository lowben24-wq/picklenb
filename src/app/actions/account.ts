"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLocale, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { getSession } from "@/lib/auth";

export type SettingsState = { error?: string; message?: string };

function loc(fd: FormData): Locale {
  const l = String(fd.get("locale") ?? "en");
  return isLocale(l) ? l : "en";
}

export async function updateProfile(_: SettingsState, fd: FormData): Promise<SettingsState> {
  const locale = loc(fd);
  const t = getDict(locale);
  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in`);
  const displayName = String(fd.get("display_name") ?? "").trim();
  const cityRaw = String(fd.get("city_id") ?? "");
  const pref = String(fd.get("preferred_locale") ?? "");
  if (displayName.length < 2 || displayName.length > 60) return { error: `${t.auth.displayName}: ${t.errors.tooShort}` };
  const { error } = await sb
    .from("profiles")
    .update({
      display_name: displayName,
      city_id: /^\d+$/.test(cityRaw) ? Number(cityRaw) : null,
      preferred_locale: pref === "fr" ? "fr" : "en",
    })
    .eq("id", user.id);
  if (error) return { error: t.form.errorGeneric };
  revalidatePath(`/${locale}/account/settings`);
  return { message: t.account.saved };
}

export async function deleteAccount(_: SettingsState, fd: FormData): Promise<SettingsState> {
  const locale = loc(fd);
  const t = getDict(locale);
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== t.account.deleteConfirmWord) {
    return { error: t.account.deleteText };
  }
  const { sb, user } = await getSession();
  if (!sb || !user) redirect(`/${locale}/sign-in`);

  // Remove the user's images, then the account (cascades to profile + listings).
  const { data: files } = await sb.storage.from("listing-images").list(user.id, { limit: 1000 });
  if (files?.length) await sb.storage.from("listing-images").remove(files.map((f) => `${user.id}/${f.name}`));
  const { error } = await sb.rpc("delete_my_account");
  if (error) {
    console.error("delete account failed", error.message);
    return { error: t.form.errorGeneric };
  }
  await sb.auth.signOut();
  redirect(`/${locale}?deleted=1`);
}
