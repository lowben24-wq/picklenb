// =============================================================================
// Global settings — edit this file to change the name, contact details,
// colours or social links. Everything else reads from here.
// =============================================================================

export const site = {
  name: "PickleNB",
  domain: "picklenb.ca",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  tagline: { en: "Find. Connect. Play.", fr: "Trouvez. Connectez. Jouez." },
  contactEmail: "support@picklenb.ca",
  social: {
    facebook: "", // e.g. "https://www.facebook.com/picklenb"
    instagram: "",
  },
  // Legal identity shown in the Terms and Privacy pages.
  // PIPEDA requires the name OR title of the person accountable for personal information.
  legal: {
    operator: "", // left empty on purpose: no personal name on the site; shown as "the operator of PickleNB"
    privacyOfficer: "", // person responsible for privacy; empty = the operator
    location: "New Brunswick, Canada",
    minAge: 16, // minimum age to create an account
    updated: "2026-12-30", // date of the current Terms / Privacy version
  },
  timeZone: "America/Moncton",
  currency: "CAD",
  colors: {
    forest: "#152D24",
    lime: "#C9F568",
    offWhite: "#F8FAF5",
    white: "#FFFFFF",
    ink: "#252525",
  },
  // Microsoft Clarity project (click maps). Public ID. Empty = no recording,
  // no banner. Visitors must accept before anything loads (components/Clarity.tsx).
  clarityId: "101e3lpdn5b" as string,
  // External analytics dashboards, linked from the admin dashboard.
  analyticsLinks: {
    cloudflare: "https://dash.cloudflare.com/?to=/:account/web-analytics",
    searchConsole: "https://search.google.com/search-console?resource_id=sc-domain:picklenb.ca",
  },
  // A city gets its own landing page once it has at least this many listings.
  cityPageMinListings: 3,
  pageSize: 24,
} as const;

export type Locale = "en" | "fr";
export const locales: Locale[] = ["en", "fr"];
export const defaultLocale: Locale = "en";
export const isLocale = (v: string | undefined | null): v is Locale => v === "en" || v === "fr";
