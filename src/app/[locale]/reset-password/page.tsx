import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { noIndex } from "@/lib/seo";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/AuthForms";

export const metadata = noIndex;

export default async function Reset({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  return (
    <AuthShell title={t.auth.resetTitle}>
      <ResetForm locale={locale} />
    </AuthShell>
  );
}
