import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import type { City } from "@/lib/listings";
import { cityName } from "@/lib/listings";

export type FilterField = {
  name: string;
  label: string;
  options: [string, string][];
  anyLabel: string;
  primary?: boolean;
};

/**
 * Plain GET form: works without JavaScript, shareable URLs, crawlable.
 * Only the main filters are visible; the rest sit behind "Filters".
 */
export function Filters({
  locale,
  action,
  cities,
  fields,
  values,
}: {
  locale: Locale;
  action: string;
  cities: City[];
  fields: FilterField[];
  values: Record<string, string | undefined>;
}) {
  const t = getDict(locale);
  const cityField: FilterField = {
    name: "city",
    label: t.filters.city,
    anyLabel: t.filters.anyCity,
    primary: true,
    options: [...cities]
      .sort((a, b) => cityName(a, locale).localeCompare(cityName(b, locale), locale))
      .map((c) => [c.slug, cityName(c, locale)]),
  };
  const all = [cityField, ...fields];
  const primary = all.filter((f) => f.primary);
  const secondary = all.filter((f) => !f.primary);
  const activeSecondary = secondary.filter((f) => values[f.name]).length;
  const hasAny = all.some((f) => values[f.name]);

  const select = (f: FilterField) => (
    <label key={f.name} className="min-w-0 flex-1 basis-40">
      <span className="sr-only">{f.label}</span>
      <select name={f.name} defaultValue={values[f.name] ?? ""} className="input" aria-label={f.label}>
        <option value="">{f.anyLabel}</option>
        {f.options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );

  return (
    <form action={action} method="get" className="card p-3 sm:p-4">
      <div className="flex flex-wrap gap-2">
        {primary.map(select)}
        <button type="submit" className="btn-primary basis-full sm:basis-auto">{t.filters.apply}</button>
      </div>
      {secondary.length > 0 && (
        <details className="mt-2" open={activeSecondary > 0}>
          <summary className="cursor-pointer select-none py-1 text-sm font-semibold text-forest">
            {t.filters.more}{activeSecondary ? ` (${activeSecondary})` : ""}
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {secondary.map((f) => (
              <div key={f.name} className="min-w-0 flex-1 basis-40">
                <span className="mb-1 block text-xs font-semibold text-muted">{f.label}</span>
                {select(f)}
              </div>
            ))}
          </div>
        </details>
      )}
      {hasAny && (
        <Link href={action} className="mt-2 inline-block text-sm text-muted underline underline-offset-2 hover:text-forest">
          {t.list.clearFilters}
        </Link>
      )}
    </form>
  );
}

export function Pagination({
  locale,
  page,
  pages,
  basePath,
  params,
}: {
  locale: Locale;
  page: number;
  pages: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const t = getDict(locale);
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && k !== "page" && sp.set(k, v));
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      {page > 1 && <Link href={href(page - 1)} className="btn-ghost" rel="prev">{t.list.previous}</Link>}
      <span className="text-sm text-muted">{page} / {pages}</span>
      {page < pages && <Link href={href(page + 1)} className="btn-ghost" rel="next">{t.list.next}</Link>}
    </nav>
  );
}
