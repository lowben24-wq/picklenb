import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDict } from "@/i18n";
import { requireUser } from "@/lib/auth";
import { noIndex } from "@/lib/seo";
import { getCities } from "@/lib/queries";
import { imageUrl, isListingType, TABLE, type CreateKind } from "@/lib/listings";
import { ListingForm } from "@/components/ListingForm";

export const metadata = noIndex;

export default async function EditPage({ params }: { params: Promise<{ locale: string; type: string; id: string }> }) {
  const { locale, type, id } = await params;
  if (!isLocale(locale) || !isListingType(type) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const t = getDict(locale);
  const { sb } = await requireUser(locale, `/${locale}/account/edit/${type}/${id}`);
  // RLS: returns the row only to its owner or an admin (with MFA).
  const { data } = await sb.from(TABLE[type]).select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const kind: CreateKind = type === "tournament" ? data.kind : type;
  return (
    <div className="pb-8">
      <div className="container-x max-w-3xl pt-10">
        <h1 className="text-3xl font-extrabold">{t.create.editTitle}</h1>
        <p className="mt-1 text-muted">{data.title}</p>
        {data.status === "published" && <p className="mt-2 text-sm text-muted">{t.create.reviewNote}</p>}
        {data.status === "rejected" && data.rejection_reason && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            <strong>{t.account.rejectedReason}:</strong> {data.rejection_reason}
          </p>
        )}
      </div>
      <ListingForm
        locale={locale}
        kind={kind}
        id={data.id}
        cities={await getCities()}
        initial={data}
        existingImage={imageUrl(data.image_path)}
        existingLogo={type === "club" ? imageUrl(data.logo_path) : null}
      />
    </div>
  );
}
