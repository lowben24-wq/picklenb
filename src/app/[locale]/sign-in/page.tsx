import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { noIndex } from "@/lib/seo";
import { safeNext } from "@/lib/auth";
import type { SearchParams } from "@/lib/params";
import { AuthShell } from "@/components/AuthShell";
import { SignInForm } from "@/components/AuthForms";

export const metadata = noIndex;

export default async function SignIn({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : "", "");
  return (
    <AuthShell title={t.auth.signInTitle} intro={t.auth.signInIntro}>
      <SignInForm locale={locale} next={next} initialError={sp.error === "link" ? t.auth.linkInvalid : undefined} />
    </AuthShell>
  );
}
