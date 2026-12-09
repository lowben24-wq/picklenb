import Link from "next/link";
import type { Locale } from "@/config/site";

/** Plain text with **bold** and [links](/path). Site paths get the locale prefix. */
export function RichText({ text, locale }: { text: string; locale: Locale }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((p, i) => {
        const b = p.match(/^\*\*([^*]+)\*\*$/);
        if (b) return <strong key={i}>{b[1]}</strong>;
        const l = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (l) {
          const [, label, href] = l;
          if (href.startsWith("/"))
            return <Link key={i} href={`/${locale}${href}`} className="font-semibold text-forest underline underline-offset-4 hover:text-ink">{label}</Link>;
          return <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest underline underline-offset-4">{label}</a>;
        }
        return p;
      })}
    </>
  );
}
