import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";

export function ListHeader({ title, intro, count, locale }: { title: string; intro: string; count: number; locale: Locale }) {
  const t = getDict(locale);
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted">{intro}</p>
      <p className="mt-4 text-sm font-medium text-muted" aria-live="polite">{t.list.results(count)}</p>
    </div>
  );
}

export function EmptyState({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-4 p-10 text-center text-muted">
      <p>{text}</p>
      {children}
    </div>
  );
}
