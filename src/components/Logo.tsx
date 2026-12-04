import Link from "next/link";
import type { Locale } from "@/config/site";

/** PickleNB.ca logo (public/logo*.webp). `inverted` = white lettering for dark backgrounds. */
export function Logo({ locale, inverted = false }: { locale: Locale; inverted?: boolean }) {
  return (
    <Link href={`/${locale}`} className="inline-flex shrink-0 items-center" aria-label="PickleNB">
      {/* eslint-disable-next-line @next/next/no-img-element -- small static logo, sized up front */}
      <img
        src={inverted ? "/logo-dark.webp" : "/logo.webp"}
        alt="PickleNB.ca"
        width={794}
        height={160}
        className={inverted ? "h-10 w-auto" : "h-6 w-auto max-[359px]:h-5 sm:h-9"}
        fetchPriority={inverted ? "auto" : "high"}
        decoding="async"
      />
    </Link>
  );
}
