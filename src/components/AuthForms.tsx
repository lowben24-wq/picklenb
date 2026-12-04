"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import type { City } from "@/lib/listings";
import {
  forgotPasswordAction, resetPasswordAction, signInAction, signUpAction, type AuthState,
} from "@/app/actions/auth";
import { SubmitButton, Turnstile } from "./Client";

function Feedback({ state }: { state: AuthState }) {
  if (state.error) return <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{state.error}</p>;
  if (state.message) return <p className="rounded-xl bg-lime/40 p-3 text-sm text-forest" role="status">{state.message}</p>;
  return null;
}

export function SignInForm({ locale, next, initialError }: { locale: Locale; next?: string; initialError?: string }) {
  const t = getDict(locale);
  const [state, action] = useActionState(signInAction, initialError ? { error: initialError } : {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Feedback state={state} />
      <label>
        <span className="label">{t.auth.email}</span>
        <input name="email" type="email" autoComplete="email" required className="input" defaultValue={state.fields?.email} />
      </label>
      <label>
        <span className="label">{t.auth.password}</span>
        <input name="password" type="password" autoComplete="current-password" required className="input" />
      </label>
      <Link href={`/${locale}/forgot-password`} className="-mt-2 self-end text-sm text-forest underline-offset-4 hover:underline">
        {t.auth.forgot}
      </Link>
      <Turnstile locale={locale} resetKey={state} />
      <SubmitButton className="btn-primary py-3">{t.auth.signIn}</SubmitButton>
      <p className="text-center text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href={`/${locale}/sign-up${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest underline-offset-4 hover:underline">
          {t.auth.signUp}
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ locale, next, cities }: { locale: Locale; next?: string; cities: City[] }) {
  const t = getDict(locale);
  const [state, action] = useActionState(signUpAction, {});
  const sorted = [...cities].sort((a, b) =>
    (locale === "fr" ? a.name_fr : a.name_en).localeCompare(locale === "fr" ? b.name_fr : b.name_en, locale));
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Feedback state={state} />
      <label>
        <span className="label">{t.auth.displayName}</span>
        <input name="display_name" required minLength={2} maxLength={60} autoComplete="nickname" className="input" defaultValue={state.fields?.display_name} />
        <span className="help">{t.auth.displayNameHelp}</span>
      </label>
      <label>
        <span className="label">{t.auth.email}</span>
        <input name="email" type="email" autoComplete="email" required className="input" defaultValue={state.fields?.email} />
      </label>
      <label>
        <span className="label">{t.auth.password}</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input" />
        <span className="help">{t.auth.passwordHelp}</span>
      </label>
      <label>
        <span className="label">{t.auth.city}</span>
        <select name="city_id" className="input" defaultValue={state.fields?.city_id ?? ""}>
          <option value="">—</option>
          {sorted.map((c) => <option key={c.id} value={c.id}>{locale === "fr" ? c.name_fr : c.name_en}</option>)}
        </select>
      </label>
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 accent-forest" />
        <span>
          {t.auth.terms("§T", "§P").split(/(§T|§P)/).map((part, i) =>
            part === "§T" ? <Link key={i} href={`/${locale}/terms`} target="_blank" className="underline">{t.auth.termsLink}</Link>
            : part === "§P" ? <Link key={i} href={`/${locale}/privacy`} target="_blank" className="underline">{t.auth.privacyLink}</Link>
            : part)}
        </span>
      </label>
      <Turnstile locale={locale} resetKey={state} />
      <SubmitButton className="btn-primary py-3">{t.auth.signUp}</SubmitButton>
      <p className="text-center text-sm text-muted">
        {t.auth.haveAccount}{" "}
        <Link href={`/${locale}/sign-in${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest underline-offset-4 hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [state, action] = useActionState(forgotPasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <Feedback state={state} />
      <label>
        <span className="label">{t.auth.email}</span>
        <input name="email" type="email" autoComplete="email" required className="input" defaultValue={state.fields?.email} />
      </label>
      <Turnstile locale={locale} resetKey={state} />
      <SubmitButton className="btn-primary py-3">{t.auth.sendLink}</SubmitButton>
    </form>
  );
}

export function ResetForm({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [state, action] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <Feedback state={state} />
      {state.message ? (
        <Link href={`/${locale}/account`} className="btn-primary py-3">{t.nav.account}</Link>
      ) : (
        <>
          <label>
            <span className="label">{t.auth.newPassword}</span>
            <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input" />
            <span className="help">{t.auth.passwordHelp}</span>
          </label>
          <SubmitButton className="btn-primary py-3">{t.auth.resetButton}</SubmitButton>
        </>
      )}
    </form>
  );
}
