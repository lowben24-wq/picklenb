import type { Metadata } from "next";
import { site, type Locale } from "@/config/site";

/** Canonical + hreflang (en-CA / fr-CA) for a path that exists in both languages. */
export function alternates(locale: Locale, path: string): Metadata["alternates"] {
  const p = path === "/" || path === "" ? "" : path.startsWith("/") ? path : `/${path}`;
  return {
    canonical: `${site.url}/${locale}${p}`,
    languages: {
      "en-CA": `${site.url}/en${p}`,
      "fr-CA": `${site.url}/fr${p}`,
      "x-default": `${site.url}/en${p}`,
    },
  };
}

export function pageMeta(
  locale: Locale,
  path: string,
  title: string,
  description: string,
  image?: string | null,
): Metadata {
  const url = `${site.url}/${locale}${path === "/" ? "" : path}`;
  return {
    title,
    description,
    alternates: alternates(locale, path),
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: locale === "fr" ? "fr_CA" : "en_CA",
      url,
      title,
      description,
      images: [{ url: image || `${site.url}/og?l=${locale}`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const noIndex: Metadata = { robots: { index: false, follow: false } };
