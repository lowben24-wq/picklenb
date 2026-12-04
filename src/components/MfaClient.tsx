"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { browserClient } from "@/lib/supabase/client";

/** TOTP enrolment / challenge for administrators (Supabase Auth MFA). */
export function MfaClient({ locale, next }: { locale: Locale; next?: string }) {
  const t = getDict(locale);
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = browserClient();
    if (!sb) return;
    (async () => {
      const { data } = await sb.auth.mfa.listFactors();
      const verified = data?.totp?.[0];
      if (verified) {
        setFactorId(verified.id);
        return;
      }
      // clean up abandoned enrolments, then start a new one
      for (const f of data?.all ?? []) {
        if (f.status === "unverified") await sb.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data: en, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `PickleNB admin ${Date.now()}` });
      if (error || !en) return setError(t.form.errorGeneric);
      setFactorId(en.id);
      setQr(en.totp.qr_code);
      setSecret(en.totp.secret);
    })();
  }, [t.form.errorGeneric]);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const sb = browserClient();
    if (!sb || !factorId) return;
    setBusy(true);
    setError("");
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, "") });
    setBusy(false);
    if (error) return setError(t.admin.mfaInvalid);
    router.replace(next ?? `/${locale}/admin`);
    router.refresh();
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-4">
      {qr && (
        <>
          <p className="text-sm">{t.admin.mfaEnrollStep}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code" className="h-48 w-48 self-center rounded-lg border border-line bg-white p-2" />
          {secret && (
            <p className="text-xs text-muted">
              {t.admin.mfaSecret}: <code className="break-all rounded bg-forest-50 px-1.5 py-0.5 text-forest">{secret}</code>
            </p>
          )}
        </>
      )}
      <label>
        <span className="label">{t.admin.mfaCode}</span>
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}" required className="input text-center text-lg tracking-[0.4em]" />
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn-primary py-3" disabled={busy || !factorId}>{t.admin.mfaVerify}</button>
    </form>
  );
}
