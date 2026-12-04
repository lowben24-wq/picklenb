"use client";
import { useActionState } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import type { City } from "@/lib/listings";
import { deleteAccount, updateProfile, type SettingsState } from "@/app/actions/account";
import { resetPasswordAction, type AuthState } from "@/app/actions/auth";
import { SubmitButton } from "./Client";

/** Submit button that asks for confirmation first (delete / cancel). */
export function ConfirmButton({ message, className, children, name, value }: { message: string; className: string; children: React.ReactNode; name?: string; value?: string }) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

function Feedback({ state }: { state: SettingsState | AuthState }) {
  if (state.error) return <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{state.error}</p>;
  if (state.message) return <p className="rounded-xl bg-lime/40 p-3 text-sm text-forest" role="status">{state.message}</p>;
  return null;
}

export function ProfileForm({ locale, cities, profile }: { locale: Locale; cities: City[]; profile: { display_name: string; city_id: number | null; preferred_locale: string } }) {
  const t = getDict(locale);
  const [state, action] = useActionState(updateProfile, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <Feedback state={state} />
      <label>
        <span className="label">{t.auth.displayName}</span>
        <input name="display_name" required minLength={2} maxLength={60} defaultValue={profile.display_name} className="input" />
      </label>
      <label>
        <span className="label">{t.auth.city}</span>
        <select name="city_id" defaultValue={profile.city_id ?? ""} className="input">
          <option value="">—</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{locale === "fr" ? c.name_fr : c.name_en}</option>)}
        </select>
      </label>
      <label>
        <span className="label">{t.account.preferredLang}</span>
        <select name="preferred_locale" defaultValue={profile.preferred_locale} className="input">
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
      </label>
      <SubmitButton className="btn-primary self-start">{t.account.save}</SubmitButton>
    </form>
  );
}

export function PasswordForm({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [state, action] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <Feedback state={state} />
      <label>
        <span className="label">{t.auth.newPassword}</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input" />
        <span className="help">{t.auth.passwordHelp}</span>
      </label>
      <SubmitButton className="btn-ghost self-start">{t.account.changePassword}</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [state, action] = useActionState(deleteAccount, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <p className="text-sm text-muted">{t.account.deleteText}</p>
      {state.error && <p className="field-error" role="alert">{state.error}</p>}
      <input name="confirm" required autoComplete="off" className="input max-w-xs" placeholder={t.account.deleteConfirmWord} aria-label={t.account.deleteConfirmWord} />
      <SubmitButton className="btn-danger self-start">{t.account.deleteButton}</SubmitButton>
    </form>
  );
}
