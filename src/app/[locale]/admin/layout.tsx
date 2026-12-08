import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { getTodoCounts } from "@/lib/admin";
import { AdminNav, type NavItem } from "@/components/admin/AdminClient";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const t = getDict(locale).admin;
  const counts = await getTodoCounts();
  const base = `/${locale}/admin`;
  const items: NavItem[] = [
    { href: base, label: t.home, icon: "home" },
    { href: `${base}/listings`, label: t.listingsCount, icon: "listings", count: counts.pending },
    { href: `${base}/reports`, label: t.reports, icon: "reports", count: counts.reports },
    { href: `${base}/users`, label: t.users, icon: "users" },
    { href: `${base}/stats`, label: t.stats, icon: "stats" },
    { href: `${base}/audit`, label: t.audit, icon: "audit" },
  ];
  return (
    <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-6 py-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-8 lg:py-8">
      <h1 className="sr-only">{t.title}</h1>
      <AdminNav items={items} waiting={t.waitingWord} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
