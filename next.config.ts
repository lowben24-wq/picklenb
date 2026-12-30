import type { NextConfig } from "next";
import { site } from "./src/config/site";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy: only our own origin, Supabase, Cloudflare Turnstile
// and Cloudflare Web Analytics, plus Microsoft Clarity when configured (loaded only
// after the visitor accepts). Its advertising-ID sync image (c.clarity.ms, bing.com)
// is deliberately left out of img-src.
const clarityScript = site.clarityId ? " https://www.clarity.ms https://scripts.clarity.ms" : "";
const clarityData = site.clarityId ? " https://*.clarity.ms" : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://static.cloudflareinsights.com${clarityScript}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseUrl}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseUrl} https://cloudflareinsights.com${clarityData}${isDev ? " ws:" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // this folder sits inside another project: pin the workspace root
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  experimental: {
    // listing images are re-encoded to WebP (≤ 2 MB) before upload
    serverActions: { bodySizeLimit: "3mb" },
  },
  async redirects() {
    return [
      { source: "/favicon.ico", destination: "/icon.svg", permanent: true },
      // old share-image URL (/og?l=en|fr)
      { source: "/og", has: [{ type: "query", key: "l", value: "en" }], destination: "/og/en", permanent: true },
      { source: "/og", destination: "/og/fr", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Keep *.vercel.app and preview URLs out of search engines (duplicate content).
      {
        source: "/:path*",
        missing: [{ type: "host", value: "picklenb\\.ca" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
