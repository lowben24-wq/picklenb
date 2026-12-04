import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireUser, safeNext } from "@/lib/auth";
import { noIndex } from "@/lib/seo";
import { AuthShell } from "@/components/AuthShell";
import { MfaClient } from "@/components/MfaClient";

export const metadata = noIndex;

export default async function MfaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const next = safeNext((await searchParams).next ?? null, `/${locale}/admin`);
  const { sb, profile } = await requireUser(locale, `/${locale}/mfa`);
  if (profile?.role !== "admin") notFound();
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel === "aal2") redirect(next);
  return (
    <AuthShell title={t.admin.mfaTitle} intro={t.admin.mfaIntro}>
      <MfaClient locale={locale} next={next} />
    </AuthShell>
  );
}
