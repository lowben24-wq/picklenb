import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { noIndex } from "@/lib/seo";
import { safeNext } from "@/lib/auth";
import { getCities } from "@/lib/queries";
import type { SearchParams } from "@/lib/params";
import { AuthShell } from "@/components/AuthShell";
import { SignUpForm } from "@/components/AuthForms";

export const metadata = noIndex;

export default async function SignUp({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SearchParams }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : "", "");
  return (
    <AuthShell title={t.auth.signUpTitle} intro={t.auth.signUpIntro}>
      <SignUpForm locale={locale} next={next} cities={await getCities()} />
    </AuthShell>
  );
}
