"use server";
import { redirect } from "next/navigation";
import { isLocale, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";
import { rateLimit } from "@/lib/security";

export type AuthState = { error?: string; message?: string; fields?: Record<string, string> };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function loc(fd: FormData): Locale {
  const l = String(fd.get("locale") ?? "en");
  return isLocale(l) ? l : "en";
}

function authError(locale: Locale, err: { code?: string; message?: string; status?: number }) {
  const t = getDict(locale).auth;
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login")) return t.invalidCredentials;
  if (code === "email_not_confirmed") return t.emailNotConfirmed;
  if (code === "weak_password" || msg.includes("password should")) return t.weakPassword;
  if (code.startsWith("captcha") || msg.includes("captcha")) return t.captchaFailed;
  if (code.includes("rate_limit") || err.status === 429) return t.emailRateLimit;
  if (code === "otp_expired" || code === "flow_state_expired") return t.linkInvalid;
  return getDict(locale).form.errorGeneric;
}

export async function signInAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const locale = loc(fd);
  const t = getDict(locale);
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const fields = { email };
  if (!EMAIL.test(email) || !password) return { error: t.auth.invalidCredentials, fields };
  if (!(await rateLimit("signin", 10, 600))) return { error: t.form.rateLimited, fields };

  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: (fd.get("captchaToken") as string) || undefined },
  });
  if (error) return { error: authError(locale, error), fields };
  redirect(safeNext(String(fd.get("next") ?? ""), `/${locale}/account`));
}

export async function signUpAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const locale = loc(fd);
  const t = getDict(locale);
  const displayName = String(fd.get("display_name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const cityId = String(fd.get("city_id") ?? "");
  const fields = { display_name: displayName, email, city_id: cityId };

  if (displayName.length < 2 || displayName.length > 60) return { error: `${t.auth.displayName}: ${t.errors.tooShort}`, fields };
  if (!EMAIL.test(email) || email.length > 200) return { error: t.errors.invalidEmail, fields };
  if (password.length < 8 || password.length > 128) return { error: t.auth.weakPassword, fields };
  if (fd.get("terms") !== "on") return { error: t.auth.termsRequired, fields };
  if (!(await rateLimit("signup", 5, 3600))) return { error: t.form.rateLimited, fields };

  const next = safeNext(String(fd.get("next") ?? ""), `/${locale}/account?welcome=1`);
  const sb = await createClient();
  const { error } = await sb.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${site.url}/auth/confirm?next=${encodeURIComponent(next)}`,
      captchaToken: (fd.get("captchaToken") as string) || undefined,
      data: {
        display_name: displayName,
        locale,
        terms_accepted: "true",
        ...(/^\d+$/.test(cityId) ? { city_id: cityId } : {}),
      },
    },
  });
  if (error) return { error: authError(locale, error), fields };
  redirect(`/${locale}/check-email`);
}

export async function forgotPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const locale = loc(fd);
  const t = getDict(locale);
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { error: t.errors.invalidEmail, fields: { email } };
  if (!(await rateLimit("forgot", 5, 3600))) return { error: t.form.rateLimited, fields: { email } };
  const sb = await createClient();
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: `${site.url}/auth/confirm?next=${encodeURIComponent(`/${locale}/reset-password`)}`,
    captchaToken: (fd.get("captchaToken") as string) || undefined,
  });
  // Same answer whether or not the account exists (no account enumeration).
  if (error && (error.code?.startsWith("captcha") || error.status === 429)) return { error: authError(locale, error) };
  return { message: t.auth.resetSent };
}

export async function resetPasswordAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const locale = loc(fd);
  const t = getDict(locale);
  const password = String(fd.get("password") ?? "");
  if (password.length < 8 || password.length > 128) return { error: t.auth.weakPassword };
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { error: t.auth.linkInvalid };
  const { error } = await sb.auth.updateUser({ password });
  if (error) {
    // Accounts with two-factor auth (admins) must enter their code first.
    if (error.code === "insufficient_aal") {
      redirect(`/${locale}/mfa?next=${encodeURIComponent(`/${locale}/reset-password`)}`);
    }
    if (error.code === "same_password") return { error: t.auth.samePassword };
    console.error("resetPassword failed:", error.code, error.status);
    return { error: authError(locale, error) };
  }
  return { message: t.auth.passwordUpdated };
}
