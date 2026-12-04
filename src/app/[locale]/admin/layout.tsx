import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const t = getDict(locale);
  const tabs = [
    [`/${locale}/admin`, t.admin.dashboard],
    [`/${locale}/admin/listings`, t.admin.queue],
    [`/${locale}/admin/listings?status=all`, t.admin.listings],
    [`/${locale}/admin/reports`, t.admin.reports],
    [`/${locale}/admin/users`, t.admin.users],
    [`/${locale}/admin/audit`, t.admin.audit],
  ];
  return (
    <div className="container-x py-8">
      <h1 className="text-2xl font-extrabold">{t.admin.title}</h1>
      <nav className="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 pb-2" aria-label="Admin">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className="shrink-0 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-medium text-forest hover:bg-forest-50">
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
