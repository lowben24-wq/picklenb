import Link from "next/link";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { formatPrice, formatShortDate } from "@/lib/format";
import { cityName, displayImage, imageUrl, listingPath, type Club, type ContentLang, type Group, type Tournament } from "@/lib/listings";
import { IconCalendar, IconPin, IconShield, IconUsers } from "./Icons";

function Media({ path, id }: { path: string | null; id: string }) {
  return (
    <div className="aspect-[16/9] w-full overflow-hidden rounded-t-[var(--radius-card)] bg-forest-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={displayImage(path, id)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
    </div>
  );
}

function levelText(locale: Locale, levels: string[]) {
  const t = getDict(locale).options.levels;
  if (levels.includes("all")) return t.all;
  return levels.map((l) => t[l as keyof typeof t] ?? l).join(", ");
}

/** Shown when the listing is bilingual, or written in the other language than the page. */
export function LangChip({ lang, locale }: { lang: ContentLang; locale: Locale }) {
  if (!lang || lang === locale) return null;
  const t = getDict(locale);
  if (lang === "bilingual") {
    return <span className="chip border border-line bg-white text-ink">FR · EN · {t.options.contentLang.bilingual}</span>;
  }
  return (
    <span className="chip border border-line bg-white text-ink" lang={lang}>
      {lang.toUpperCase()} · {t.detail.inLang(lang)}
    </span>
  );
}

const cardClass =
  "card group relative flex h-full flex-col transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(21,45,36,0.35)] focus-within:shadow-[0_6px_24px_-12px_rgba(21,45,36,0.35)]";

export function TournamentCard({ t: item, locale, past = false }: { t: Tournament; locale: Locale; past?: boolean }) {
  const t = getDict(locale);
  const price = item.is_free ? t.card.free : formatPrice(locale, item.entry_fee) || t.card.priceTbc;
  const reg = t.options.regStatus[item.registration_status];
  return (
    <article className={cardClass}>
      <Media path={item.image_path} id={item.id} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {item.kind === "official" ? (
            <span className="chip-lime"><IconShield className="mr-1 h-3.5 w-3.5" />{t.types.official}</span>
          ) : (
            <span className="chip">{t.types.community}</span>
          )}
          {!past && <span className={`chip ${item.registration_status === "open" ? "" : "bg-gray-100 text-muted"}`}>{reg}</span>}
          <LangChip lang={item.content_lang} locale={locale} />
        </div>
        <h3 className="text-base font-bold leading-snug">
          <Link href={listingPath(locale, "tournament", item.slug)} className="after:absolute after:inset-0 focus:outline-none">
            {item.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <IconCalendar className="h-4 w-4 shrink-0" />
          {formatShortDate(locale, item.start_date)}
          {item.end_date && item.end_date !== item.start_date ? ` – ${formatShortDate(locale, item.end_date)}` : ""}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <IconPin className="h-4 w-4 shrink-0" /> {cityName(item.city, locale)}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="text-muted">{levelText(locale, item.levels)}</span>
          <span className="font-semibold text-forest">{price}</span>
        </div>
      </div>
    </article>
  );
}

export function GroupCard({ g, locale }: { g: Group; locale: Locale }) {
  const t = getDict(locale);
  return (
    <article className={cardClass}>
      <Media path={g.image_path} id={g.id} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          <span className={g.accepts_new_members ? "chip-lime" : "chip bg-gray-100 text-muted"}>
            {g.accepts_new_members ? t.card.newMembers : t.card.noNewMembers}
          </span>
          <span className="chip">{t.options.frequency[g.frequency as keyof typeof t.options.frequency]}</span>
          <LangChip lang={g.content_lang} locale={locale} />
        </div>
        <h3 className="text-base font-bold leading-snug">
          <Link href={listingPath(locale, "group", g.slug)} className="after:absolute after:inset-0 focus:outline-none">
            {g.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <IconPin className="h-4 w-4 shrink-0" /> {cityName(g.city, locale)}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="text-muted">{levelText(locale, g.levels)}</span>
          <span className="font-semibold text-forest">{g.is_free ? t.card.free : formatPrice(locale, g.fee)}</span>
        </div>
      </div>
    </article>
  );
}

export function ClubCard({ c, locale }: { c: Club; locale: Locale }) {
  const t = getDict(locale);
  const logo = imageUrl(c.logo_path);
  return (
    <article className={cardClass}>
      <div className="relative">
        <Media path={c.image_path} id={c.id} />
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" loading="lazy" className="absolute -bottom-6 left-4 h-14 w-14 rounded-xl border-2 border-white bg-white object-contain shadow-sm" />
        )}
      </div>
      <div className={`flex flex-1 flex-col gap-2 p-4 ${logo ? "pt-8" : ""}`}>
        <div className="flex flex-wrap gap-1.5">
          {c.verified && <span className="chip-lime"><IconShield className="mr-1 h-3.5 w-3.5" />{t.card.verified}</span>}
          <span className={c.accepts_new_members ? "chip" : "chip bg-gray-100 text-muted"}>
            {c.accepts_new_members ? t.card.newMembers : t.card.noNewMembers}
          </span>
          <LangChip lang={c.content_lang} locale={locale} />
        </div>
        <h3 className="text-base font-bold leading-snug">
          <Link href={listingPath(locale, "club", c.slug)} className="after:absolute after:inset-0 focus:outline-none">
            {c.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <IconPin className="h-4 w-4 shrink-0" /> {cityName(c.city, locale)}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2 text-sm text-muted">
          <span>{t.options.courtType[c.court_type as keyof typeof t.options.courtType]}</span>
          <span className="flex items-center gap-1">
            <IconUsers className="h-4 w-4" />
            {c.languages.map((l) => l.toUpperCase()).join(" · ")}
          </span>
        </div>
      </div>
    </article>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
