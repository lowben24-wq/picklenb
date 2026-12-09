import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { guides } from "@/content/guides";
import { allPublishedSlugs, cityListingCounts, getCities } from "@/lib/queries";

export const revalidate = 3600;

function entry(path: string, lastModified?: string, priority = 0.6): MetadataRoute.Sitemap[number] {
  return {
    url: `${site.url}/en${path}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: { languages: { "en-CA": `${site.url}/en${path}`, "fr-CA": `${site.url}/fr${path}` } },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, cities, counts] = await Promise.all([allPublishedSlugs(), getCities(), cityListingCounts()]);
  const fixed = ["", "/tournaments/official", "/tournaments/community", "/tournaments/past", "/groups", "/clubs", "/cities"].map((p) =>
    entry(p, undefined, p === "" ? 1 : 0.8),
  );
  const legal = ["/about", "/contact", "/terms", "/privacy"].map((p) => entry(p, undefined, 0.2));
  const items = [
    ...slugs.tournaments.map((r) => entry(`/tournaments/${r.slug}`, r.updated_at, 0.7)),
    ...slugs.groups.map((r) => entry(`/groups/${r.slug}`, r.updated_at, 0.6)),
    ...slugs.clubs.map((r) => entry(`/clubs/${r.slug}`, r.updated_at, 0.6)),
  ];
  const guidePages = [entry("/guides", undefined, 0.7), ...guides.map((g) => entry(`/guides/${g.slug}`, g.updated, 0.7))];
  const cityPages = cities
    .filter((c) => (counts.get(c.id) ?? 0) >= site.cityPageMinListings)
    .map((c) => entry(`/cities/${c.slug}`, undefined, 0.6));
  // Each URL is listed once (EN) with its FR alternate, plus the FR version itself.
  const all = [...fixed, ...guidePages, ...items, ...cityPages, ...legal];
  return [...all, ...all.map((e) => ({ ...e, url: e.url.replace(`${site.url}/en`, `${site.url}/fr`) }))];
}
