import Link from "next/link";
import { getDict } from "@/i18n";

// Rendered inside the [locale] layout; the language comes from <html lang>, so
// we show both languages to stay simple and correct.
export default function NotFound() {
  const en = getDict("en");
  const fr = getDict("fr");
  return (
    <div className="container-x py-24 text-center">
      <p className="text-6xl font-extrabold text-lime [-webkit-text-stroke:2px_#152D24]">404</p>
      <h1 className="mt-4 text-2xl font-bold">{en.pages.notFoundTitle} · {fr.pages.notFoundTitle}</h1>
      <p className="mt-2 text-muted">{en.pages.notFoundText}</p>
      <p className="text-muted">{fr.pages.notFoundText}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/en" className="btn-primary">{en.pages.backHome}</Link>
        <Link href="/fr" className="btn-ghost">{fr.pages.backHome}</Link>
      </div>
    </div>
  );
}
