import Link from "next/link";
import { site } from "@/config/site";
import { JsonLd } from "./JsonLd";

export type Crumb = { name: string; href: string };

/** Home › Section › City, plus the BreadcrumbList data Google shows in results. */
export function Breadcrumbs({ items, current }: { items: Crumb[]; current: string }) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            ...items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${site.url}${c.href}` })),
            { "@type": "ListItem", position: items.length + 1, name: current },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-x-1.5">
          {items.map((c, i) => (
            <li key={c.href} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              <Link href={c.href} className="hover:text-forest hover:underline">{c.name}</Link>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
