import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import "../globals.css";
import { isLocale, locales, site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { TrackVisit } from "@/components/Client";
import { Clarity } from "@/components/Clarity";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: `%s | ${site.name}` },
    description: t.meta.description,
    applicationName: site.name,
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: locale === "fr" ? "fr_CA" : "en_CA",
      title: t.meta.title,
      description: t.meta.description,
      images: [{ url: `/og/${locale}`, width: 1200, height: 630 }],
    },
  };
}

export const viewport: Viewport = { themeColor: site.colors.forest, width: "device-width", initialScale: 1 };

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const cfToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
  return (
    <html lang={locale === "fr" ? "fr-CA" : "en-CA"} className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans">
        <Header locale={locale as Locale} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={locale as Locale} />
        <TrackVisit />
        <Clarity locale={locale as Locale} />
        {cfToken && (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: cfToken })}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
