import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireUser } from "@/lib/auth";
import { noIndex } from "@/lib/seo";
import { getCities } from "@/lib/queries";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/AccountClient";

export const metadata = noIndex;

export default async function Settings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const { profile } = await requireUser(locale, `/${locale}/account/settings`);
  const cities = await getCities();
  return (
    <div className="container-x max-w-2xl py-10">
      <Link href={`/${locale}/account`} className="text-sm text-muted hover:text-forest">← {t.account.title}</Link>
      <h1 className="mt-2 text-3xl font-extrabold">{t.account.settings}</h1>
      <section className="card mt-8 p-6">
        <h2 className="mb-4 text-lg font-bold">{t.account.profile}</h2>
        <ProfileForm locale={locale} cities={cities} profile={profile} />
      </section>
      <section className="card mt-6 p-6">
        <h2 className="mb-4 text-lg font-bold">{t.account.changePassword}</h2>
        <PasswordForm locale={locale} />
      </section>
      <section className="card mt-6 border-red-200 p-6">
        <h2 className="mb-4 text-lg font-bold text-red-800">{t.account.dangerZone}</h2>
        <DeleteAccountForm locale={locale} />
      </section>
    </div>
  );
}
