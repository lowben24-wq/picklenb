"use client";
import { useActionState, useState } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { submitReport, type ReportState } from "@/app/actions/report";
import { SubmitButton, Turnstile } from "./Client";
import { IconFlag } from "./Icons";

export function ReportForm({ locale, type, id }: { locale: Locale; type: string; id: string }) {
  const t = getDict(locale);
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ReportState, FormData>(submitReport, { status: "idle" });

  if (state.status === "sent") return <p className="text-sm text-forest" role="status">{t.report.sent}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 self-start text-sm text-muted underline-offset-4 hover:text-forest hover:underline">
        <IconFlag /> {t.detail.report}
      </button>
    );
  }
  return (
    <form action={action} className="card flex flex-col gap-3 p-4">
      <p className="font-semibold text-forest">{t.report.title}</p>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <label>
        <span className="label">{t.report.reason}</span>
        <select name="reason" required className="input" defaultValue="">
          <option value="" disabled>—</option>
          <option value="incorrect">{t.report.incorrect}</option>
          <option value="fraudulent">{t.report.fraudulent}</option>
          <option value="abusive">{t.report.abusive}</option>
          <option value="other">{t.report.other}</option>
        </select>
      </label>
      <label>
        <span className="label">{t.report.details}</span>
        <textarea name="details" maxLength={1000} rows={3} className="input" />
      </label>
      <Turnstile locale={locale} resetKey={state} />
      {state.status !== "idle" && (
        <p className="field-error" role="alert">
          {state.status === "limited" ? t.form.rateLimited : state.status === "captcha" ? t.auth.captchaFailed : t.form.errorGeneric}
        </p>
      )}
      <div className="flex gap-2">
        <SubmitButton>{t.report.send}</SubmitButton>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>{t.report.cancel}</button>
      </div>
    </form>
  );
}
