import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const isProd = site.url.includes(site.domain);
  return {
    rules: isProd
      ? {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/*/account", "/*/admin", "/*/create/", "/*/mfa", "/*/sign-in", "/*/sign-up",
            "/*/forgot-password", "/*/reset-password", "/*/check-email", "/*/search", "/auth/", "/api/",
          ],
        }
      : { userAgent: "*", disallow: "/" }, // never index previews / staging
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
