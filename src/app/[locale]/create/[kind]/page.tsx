import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireUser } from "@/lib/auth";
import { noIndex } from "@/lib/seo";
import { getCities } from "@/lib/queries";
import { isCreateKind } from "@/lib/listings";
import type { SearchParams } from "@/lib/params";
import { ListingForm } from "@/components/ListingForm";

export const metadata = noIndex;

const DROP_ON_DUPLICATE = [
  "id", "slug", "status", "owner_id", "created_at", "updated_at", "published_at", "submitted_at", "verified", "verified_at",
  "rejection_reason", "featured_until", "sanction_verified", "sanction_verified_at", "image_path",
  "start_date", "end_date", "registration_deadline",
];

export default async function CreatePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; kind: string }>;
  searchParams: SearchParams;
}) {
  const { locale, kind } = await params;
  if (!isLocale(locale) || !isCreateKind(kind)) notFound();
  const t = getDict(locale);
  const { sb, profile } = await requireUser(locale, `/${locale}/create/${kind}`);
  const sp = await searchParams;

  // "Duplicate" an earlier tournament: prefill everything except dates and image.
  let initial: Record<string, unknown> = { content_lang: locale, city_id: profile?.city_id ?? "" };
  let notice: string | undefined;
  const from = typeof sp.from === "string" ? sp.from : "";
  if (from && (kind === "official" || kind === "community")) {
    const { data } = await sb.from("tournaments").select("*").eq("id", from).maybeSingle();
    if (data) {
      initial = Object.fromEntries(Object.entries(data).filter(([k]) => !DROP_ON_DUPLICATE.includes(k)));
      notice = t.create.duplicateNote;
    }
  }

  return (
    <div className="pb-8">
      <div className="container-x max-w-3xl pt-10">
        <h1 className="text-3xl font-extrabold">{t.create.newTitle[kind]}</h1>
        <p className="mt-2 text-sm text-muted">{t.create.reviewNote}</p>
        {profile?.is_suspended && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{t.account.suspended}</p>}
      </div>
      <ListingForm locale={locale} kind={kind} cities={await getCities()} initial={initial} notice={notice} />
    </div>
  );
}
