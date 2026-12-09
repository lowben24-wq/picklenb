// Detail views shared by the public pages and the form preview.
// Pure components (no data fetching) so they render on server and client.
import { site, type Locale } from "@/config/site";
import { getDict } from "@/i18n";
import Link from "next/link";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { formatDate, formatDateTime, formatPrice, formatTime, todayNB } from "@/lib/format";
import { cityName, imageUrl, listingPath, type Club, type Group, type ListingType, type Tournament } from "@/lib/listings";
import { ShareButtons, TrackView, TrackedLink } from "./Client";
import { ReportForm } from "./ReportForm";
import { IconCalendar, IconExternal, IconPin, IconShield } from "./Icons";
import { LangChip, Placeholder } from "./ListingCards";

// preview: form preview / admin review (no tracking, share or report).
// liveLinks: in admin review, outbound links stay clickable (new tab, no tracking).
type Opts = { locale: Locale; preview?: boolean; liveLinks?: boolean; previewImage?: string | null; cityHref?: string; crumbs?: Crumb[] };

/** City name; a link to the city page when there is one. */
function CityLabel({ name, href }: { name: string; href?: string }) {
  return href ? <Link href={href} className="underline-offset-4 hover:text-forest hover:underline">{name}</Link> : <>{name}</>;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === "" || children === false) return null;
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-3 border-b border-line py-3 last:border-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

function Hero({ src, label }: { src: string | null; label: string }) {
  if (!src) {
    // compact brand banner when there is no photo
    return (
      <div className="h-36 w-full overflow-hidden rounded-[var(--radius-card)] sm:h-44">
        <Placeholder label={label} compact />
      </div>
    );
  }
  return (
    <div className="aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-card)] bg-forest sm:aspect-[21/9]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </div>
  );
}

type Action = { href: string; label: string; primary?: boolean; external?: boolean };

function Sidebar({
  type, id, actions, locale, preview, liveLinks, title, slug, note,
}: { type: ListingType; id: string; actions: Action[]; locale: Locale; preview?: boolean; liveLinks?: boolean; title: string; slug: string; note?: string }) {
  const t = getDict(locale);
  const url = `${site.url}${listingPath(locale, type, slug)}`;
  return (
    <aside className="flex min-w-0 flex-col gap-4 @4xl:sticky @4xl:top-24 @4xl:self-start">
      <div className="card flex flex-col gap-2 p-5">
        {actions.map((a) =>
          a.external && !preview ? (
            <TrackedLink key={a.href} href={a.href} type={type} id={id} className={a.primary ? "btn-primary w-full py-3" : "btn-ghost w-full"}>
              {a.label} <IconExternal className="h-4 w-4" />
            </TrackedLink>
          ) : preview && liveLinks ? (
            <a key={a.href} href={a.href} target={a.external ? "_blank" : undefined} rel="noopener noreferrer nofollow"
               className={`${a.primary ? "btn-primary w-full py-3" : "btn-ghost w-full"} min-w-0`}>
              <span className="truncate">{a.label}</span> {a.external && <IconExternal className="h-4 w-4 shrink-0" />}
            </a>
          ) : (
            <a key={a.href} href={preview ? undefined : a.href} className={a.primary ? "btn-primary w-full py-3" : "btn-ghost w-full"}>
              {a.label}
            </a>
          ),
        )}
        {preview && liveLinks && (
          <ul className="mt-2 space-y-1 break-all text-xs text-muted">
            {actions.filter((a) => a.external).map((a) => <li key={a.href}>{a.href}</li>)}
          </ul>
        )}
        {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      </div>
      {!preview && (
        <>
          <ShareButtons url={url} title={title} labels={{ share: t.detail.share, copied: t.detail.copied, facebook: t.detail.shareFacebook }} />
          <ReportForm locale={locale} type={type} id={id} />
        </>
      )}
    </aside>
  );
}

function contactActions(locale: Locale, x: { contact_email: string | null; contact_phone: string | null }): Action[] {
  const t = getDict(locale);
  const out: Action[] = [];
  if (x.contact_email) out.push({ href: `mailto:${x.contact_email}`, label: `${t.detail.email} · ${x.contact_email}` });
  if (x.contact_phone) out.push({ href: `tel:${x.contact_phone.replace(/[^\d+]/g, "")}`, label: `${t.detail.phone} · ${x.contact_phone}` });
  return out;
}

function list<T extends string>(values: T[] | null | undefined, labels: Record<string, string>) {
  if (!values?.length) return null;
  return values.map((v) => labels[v] ?? v).join(", ");
}

function Layout({ children, sidebar }: { children: React.ReactNode; sidebar: React.ReactNode }) {
  // Two columns depend on the space available, not the screen: the admin and form previews are narrower.
  return (
    <div className="@container mt-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 @4xl:grid-cols-[minmax(0,1fr)_20rem]">{children}{sidebar}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function TournamentDetail({ item: x, locale, preview, liveLinks, previewImage, cityHref, crumbs }: Opts & { item: Tournament }) {
  const t = getDict(locale);
  const o = t.options;
  const img = previewImage !== undefined ? previewImage : imageUrl(x.image_path);
  const when = [
    formatDate(locale, x.start_date),
    x.start_time ? `${t.detail.at} ${formatTime(locale, x.start_time)}` : "",
    x.end_date && x.end_date !== x.start_date ? `${t.detail.to} ${formatDate(locale, x.end_date)}` : "",
    x.end_time ? `– ${formatTime(locale, x.end_time)}` : "",
  ].filter(Boolean).join(" ");
  const ended = !preview && (x.status === "expired" || (x.end_date ?? x.start_date) < todayNB());
  const actions: Action[] = [
    ...(x.registration_url && !ended ? [{ href: x.registration_url, label: t.detail.register, primary: true, external: true }] : []),
    ...contactActions(locale, x),
    ...(x.website_url ? [{ href: x.website_url, label: t.detail.website, external: true }] : []),
    ...(x.facebook_url ? [{ href: x.facebook_url, label: t.detail.facebook, external: true }] : []),
    ...(x.dupr_url ? [{ href: x.dupr_url, label: "DUPR", external: true }] : []),
  ];
  if (!actions.some((a) => a.primary) && actions[0]) actions[0].primary = true;

  return (
    <article className="container-x py-8" lang={(x.content_lang === "bilingual" ? locale : x.content_lang) === "fr" ? "fr-CA" : "en-CA"}>
      {!preview && crumbs && <Breadcrumbs items={crumbs} current={x.title} />}
      {!preview && !ended && <TrackView type="tournament" id={x.id} />}
      {ended && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3 text-sm">
          <span className="font-medium text-ink">{t.detail.ended}</span>
          <Link href={`/${locale}/tournaments/${x.kind}`} className="font-semibold text-forest underline underline-offset-4">{t.detail.seeUpcoming} →</Link>
        </div>
      )}
      <Hero src={img} label={x.kind === "official" ? t.types.official : t.types.community} />
      <div className="mt-6 flex flex-wrap gap-2">
        {x.kind === "official" ? (
          <span className="chip-lime"><IconShield className="mr-1 h-3.5 w-3.5" />{t.types.official}</span>
        ) : (
          <span className="chip">{t.types.community}</span>
        )}
        {!ended && <span className="chip">{o.regStatus[x.registration_status]}</span>}
        <span className="chip">{x.is_free ? t.card.free : formatPrice(locale, x.entry_fee) || t.card.priceTbc}</span>
        <LangChip lang={x.content_lang} locale={locale} />
      </div>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{x.title}</h1>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
        <span className="flex items-center gap-1.5"><IconCalendar /> {when}</span>
        <span className="flex items-center gap-1.5"><IconPin /> <CityLabel name={cityName(x.city, locale)} href={preview ? undefined : cityHref} /></span>
      </p>

      <Layout
        sidebar={
          <Sidebar type="tournament" id={x.id} actions={actions} locale={locale} preview={preview} liveLinks={liveLinks} title={x.title} slug={x.slug} note={t.detail.externalNote} />
        }
      >
        <div>
          <p className="text-lg leading-relaxed">{x.summary}</p>
          {x.details && <div className="prose-plain mt-4">{x.details}</div>}

          <dl className="card mt-8 px-5">
            <Fact label={t.detail.when}>{when}</Fact>
            <Fact label={t.detail.where}>
              {x.venue_name}
              <br />
              <span className="font-normal text-muted">{x.venue_address}, {cityName(x.city, locale)}</span>
            </Fact>
            <Fact label={t.detail.organizer}>{x.organizer_name}</Fact>
            <Fact label={t.detail.levels}>{list(x.levels, o.levels)}</Fact>
            <Fact label={t.detail.categories}>{list(x.categories, o.categories)}</Fact>
            <Fact label={t.detail.format}>{x.format ? o.formats[x.format as keyof typeof o.formats] : null}</Fact>
            <Fact label={t.detail.courts}>{o.courtType[x.court_type]}</Fact>
            <Fact label={t.detail.price}>{x.is_free ? t.card.free : formatPrice(locale, x.entry_fee) || t.card.priceTbc}</Fact>
            <Fact label={t.detail.registration}>{o.regStatus[x.registration_status]}</Fact>
            <Fact label={t.detail.deadline}>{x.registration_deadline ? formatDate(locale, x.registration_deadline) : null}</Fact>
            <Fact label={t.detail.maxParticipants}>{x.max_participants}</Fact>
            <Fact label={t.detail.ageCategories}>{x.age_categories}</Fact>
            <Fact label={t.detail.prizes}>{x.prizes}</Fact>
          </dl>

          {x.kind === "official" ? (
            <div className="mt-6 flex gap-3 rounded-[var(--radius-card)] bg-lime/40 p-4 text-sm">
              <IconShield className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
              <p>
                <strong>{t.detail.sanctionedBy} {x.sanctioning_body}.</strong> {x.sanction_verified ? t.detail.sanctionNote : null}
              </p>
            </div>
          ) : (
            <p className="mt-6 text-sm text-muted">{t.detail.notSanctionedNote}</p>
          )}
          {!preview && (
            <p className="mt-6 text-xs text-muted">{t.detail.lastUpdated}: {formatDateTime(locale, x.updated_at)}</p>
          )}
        </div>
      </Layout>
    </article>
  );
}

// ---------------------------------------------------------------------------
export function GroupDetail({ item: x, locale, preview, liveLinks, previewImage, cityHref, crumbs }: Opts & { item: Group }) {
  const t = getDict(locale);
  const o = t.options;
  const img = previewImage !== undefined ? previewImage : imageUrl(x.image_path);
  const actions: Action[] = [
    ...(x.join_url ? [{ href: x.join_url, label: t.detail.join, primary: true, external: true }] : []),
    ...(x.facebook_url ? [{ href: x.facebook_url, label: t.detail.facebook, external: true }] : []),
    ...(x.messenger_url ? [{ href: x.messenger_url, label: t.detail.messenger, external: true }] : []),
    ...(x.whatsapp_url ? [{ href: x.whatsapp_url, label: t.detail.whatsapp, external: true }] : []),
    ...contactActions(locale, x),
    ...(x.other_url ? [{ href: x.other_url, label: t.detail.otherLink, external: true }] : []),
  ];
  if (!x.join_url && actions[0]) actions[0].primary = true;

  return (
    <article className="container-x py-8" lang={(x.content_lang === "bilingual" ? locale : x.content_lang) === "fr" ? "fr-CA" : "en-CA"}>
      {!preview && crumbs && <Breadcrumbs items={crumbs} current={x.title} />}
      {!preview && <TrackView type="group" id={x.id} />}
      <Hero src={img} label={t.types.group} />
      <div className="mt-6 flex flex-wrap gap-2">
        <span className={x.accepts_new_members ? "chip-lime" : "chip bg-gray-100 text-muted"}>
          {x.accepts_new_members ? t.card.newMembers : t.card.noNewMembers}
        </span>
        <span className="chip">{o.groupType[x.group_type as keyof typeof o.groupType]}</span>
        <span className="chip">{x.is_free ? t.card.free : formatPrice(locale, x.fee)}</span>
        <LangChip lang={x.content_lang} locale={locale} />
      </div>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{x.title}</h1>
      <p className="mt-3 flex items-center gap-1.5 text-muted"><IconPin /> <CityLabel name={cityName(x.city, locale)} href={preview ? undefined : cityHref} /></p>

      <Layout sidebar={<Sidebar type="group" id={x.id} actions={actions} locale={locale} preview={preview} liveLinks={liveLinks} title={x.title} slug={x.slug} />}>
        <div>
          <p className="text-lg leading-relaxed">{x.summary}</p>
          {x.details && <div className="prose-plain mt-4">{x.details}</div>}
          <dl className="card mt-8 px-5">
            <Fact label={t.detail.levels}>{list(x.levels, o.levels)}</Fact>
            <Fact label={t.detail.groupType}>{o.groupType[x.group_type as keyof typeof o.groupType]}</Fact>
            <Fact label={t.detail.frequency}>{o.frequency[x.frequency as keyof typeof o.frequency]}</Fact>
            <Fact label={t.detail.days}>{list(x.usual_days, o.days)}</Fact>
            <Fact label={t.detail.times}>{x.usual_times}</Fact>
            <Fact label={t.detail.language}>{o.groupLang[x.group_lang as keyof typeof o.groupLang]}</Fact>
            <Fact label={t.detail.groupFee}>{x.is_free ? t.card.free : formatPrice(locale, x.fee)}</Fact>
            <Fact label={t.detail.where}>
              {x.venue_name || x.venue_address ? (
                <>
                  {x.venue_name}
                  {x.venue_name && x.venue_address ? <br /> : null}
                  <span className="font-normal text-muted">{x.venue_address}</span>
                </>
              ) : null}
            </Fact>
            <Fact label={t.detail.courts}>{x.court_type ? o.courtType[x.court_type as keyof typeof o.courtType] : null}</Fact>
            <Fact label={t.detail.members}>{x.member_count}</Fact>
            <Fact label={t.detail.playersWanted}>{x.players_wanted}</Fact>
            <Fact label={t.detail.ageRange}>{x.age_range}</Fact>
          </dl>
          {!preview && <p className="mt-6 text-xs text-muted">{t.detail.lastUpdated}: {formatDateTime(locale, x.updated_at)}</p>}
        </div>
      </Layout>
    </article>
  );
}

// ---------------------------------------------------------------------------
export function ClubDetail({ item: x, locale, preview, liveLinks, previewImage, cityHref, crumbs, previewLogo }: Opts & { item: Club; previewLogo?: string | null }) {
  const t = getDict(locale);
  const o = t.options;
  const img = previewImage !== undefined ? previewImage : imageUrl(x.image_path);
  const logo = previewLogo !== undefined ? previewLogo : imageUrl(x.logo_path);
  const actions: Action[] = [
    ...(x.join_url ? [{ href: x.join_url, label: t.detail.joinClub, primary: true, external: true }] : []),
    ...(x.website_url ? [{ href: x.website_url, label: t.detail.website, external: true }] : []),
    ...contactActions(locale, x),
    ...(x.facebook_url ? [{ href: x.facebook_url, label: t.detail.facebook, external: true }] : []),
    ...(x.instagram_url ? [{ href: x.instagram_url, label: t.detail.instagram, external: true }] : []),
  ];
  if (!x.join_url && actions[0]) actions[0].primary = true;

  return (
    <article className="container-x py-8" lang={(x.content_lang === "bilingual" ? locale : x.content_lang) === "fr" ? "fr-CA" : "en-CA"}>
      {!preview && crumbs && <Breadcrumbs items={crumbs} current={x.title} />}
      {!preview && <TrackView type="club" id={x.id} />}
      <Hero src={img} label={t.types.club} />
      <div className="mt-6 flex items-center gap-4">
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="h-16 w-16 rounded-xl border border-line bg-white object-contain" />
        )}
        <div className="flex flex-wrap gap-2">
          {x.verified && <span className="chip-lime"><IconShield className="mr-1 h-3.5 w-3.5" />{t.card.verified}</span>}
          <span className={x.accepts_new_members ? "chip" : "chip bg-gray-100 text-muted"}>
            {x.accepts_new_members ? t.card.newMembers : t.card.noNewMembers}
          </span>
          <LangChip lang={x.content_lang} locale={locale} />
        </div>
      </div>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{x.title}</h1>
      <p className="mt-3 flex items-center gap-1.5 text-muted"><IconPin /> <CityLabel name={cityName(x.city, locale)} href={preview ? undefined : cityHref} /></p>

      <Layout sidebar={<Sidebar type="club" id={x.id} actions={actions} locale={locale} preview={preview} liveLinks={liveLinks} title={x.title} slug={x.slug} />}>
        <div>
          <p className="text-lg leading-relaxed">{x.summary}</p>
          {x.details && <div className="prose-plain mt-4">{x.details}</div>}
          <dl className="card mt-8 px-5">
            <Fact label={t.detail.address}>{x.address}, {cityName(x.city, locale)}</Fact>
            <Fact label={t.detail.courts}>{o.courtType[x.court_type as keyof typeof o.courtType]}</Fact>
            <Fact label={t.detail.courtCount}>{x.court_count}</Fact>
            <Fact label={t.detail.languages}>{list(x.languages, o.languages)}</Fact>
            <Fact label={t.detail.levels}>{list(x.levels, o.levels)}</Fact>
            <Fact label={t.detail.schedule}>{x.schedule ? <span className="whitespace-pre-line">{x.schedule}</span> : null}</Fact>
            <Fact label={t.detail.annualFee}>{x.annual_fee !== null ? formatPrice(locale, x.annual_fee) : null}</Fact>
            <Fact label={t.detail.dropInFee}>{x.drop_in_fee !== null ? formatPrice(locale, x.drop_in_fee) : null}</Fact>
            <Fact label={t.detail.affiliation}>{x.affiliation}</Fact>
            <Fact label={t.detail.services}>{list(x.services, o.services)}</Fact>
          </dl>
          {!preview && <p className="mt-6 text-xs text-muted">{t.detail.lastUpdated}: {formatDateTime(locale, x.updated_at)}</p>}
        </div>
      </Layout>
    </article>
  );
}
