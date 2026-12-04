import Link from "next/link";
import type { Locale } from "@/config/site";

/** Typographic logo: "Pickle" in forest green, "NB" in a lime-on-forest tag. */
export function Logo({ locale, inverted = false }: { locale: Locale; inverted?: boolean }) {
  return (
    <Link href={`/${locale}`} className="inline-flex shrink-0 items-center text-lg font-extrabold tracking-tight max-[359px]:text-base sm:text-xl" aria-label="PickleNB">
      <span className={inverted ? "text-white" : "text-forest"}>Pickle</span>
      <span
        className={`ml-0.5 rounded-md px-1.5 leading-7 ${inverted ? "bg-lime text-forest" : "bg-forest text-lime"}`}
      >
        NB
      </span>
    </Link>
  );
}
