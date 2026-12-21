"use client";
// One form for the four listing kinds. Only relevant fields are shown;
// optional ones sit in a collapsible "More details" section. Preview before submit.
import { useEffect, useRef, useState, useTransition } from "react";
import type { Locale } from "@/config/site";
import { getDict } from "@/i18n";
import { saveListing } from "@/app/actions/listings";
import {
  CATEGORIES, COURT_TYPES, DAYS, FORMATS, FREQUENCIES, GROUP_LANGS, GROUP_TYPES, LANGUAGES, LEVELS,
  REG_STATUSES, SERVICES, type City, type Club, type CreateKind, type Group, type Tournament,
} from "@/lib/listings";
import { COVERS, coverOf, coverSrc, isCover, type Cover } from "@/lib/covers";
import type { FieldErrors } from "@/lib/validation";
import { todayNB } from "@/lib/format";
import { ClubDetail, GroupDetail, TournamentDetail } from "./ListingDetail";
import { CityPicker } from "./CityPicker";

// ---------------------------------------------------------------------------
// Autosave: what the user types is kept in this browser (localStorage) so a
// closed tab, a refresh or a lost connection does not lose it. Nothing leaves
// the device; the copy is removed once the listing is saved, and expires after 14 days.
const DRAFT_TTL = 14 * 86_400_000;
type Saved = { at: number; v: Record<string, string[]> };

function readDraft(key: string): Saved | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Saved;
    if (!d?.at || Date.now() - d.at > DRAFT_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return d;
  } catch {
    return null;
  }
}

function serialize(form: HTMLFormElement): Record<string, string[]> {
  const v: Record<string, string[]> = {};
  for (const [k, val] of new FormData(form)) {
    if (typeof val !== "string" || ["locale", "kind", "id"].includes(k)) continue;
    (v[k] ??= []).push(val);
  }
  return v;
}

function restore(form: HTMLFormElement, v: Record<string, string[]>) {
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    const name = el.name;
    if (!name || el.type === "file" || el.type === "hidden" || !(name in v)) continue;
    if (el.type === "checkbox" || el.type === "radio") el.checked = v[name].includes(el.value);
    else el.value = v[name][0] ?? "";
  }
  // checkbox groups with nothing checked are absent from FormData: uncheck them
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    if (el.type === "checkbox" && el.name && !(el.name in v)) el.checked = false;
  }
}

type Initial = Record<string, unknown>;
type T = ReturnType<typeof getDict>;

// ---------------------------------------------------------------------------
// Image pre-processing: resize + re-encode in the browser. Re-encoding through
// a canvas drops all EXIF metadata (GPS position, camera, etc.).
async function processImage(file: File, maxSize: number): Promise<Blob | null> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25 * 1024 * 1024) return null;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) return null;
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const toBlob = (type: string, q: number) =>
    new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), type, q));
  let blob = await toBlob("image/webp", 0.82);
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.85); // Safari fallback
  return blob;
}

// ---------------------------------------------------------------------------
// Small field helpers
function useField(errors: FieldErrors, t: T) {
  return (name: string) => {
    const e = errors[name];
    if (!e) return null;
    const msg = e === "chooseAtLeastOne" ? t.form.chooseAtLeastOne : t.errors[e];
    return <p className="field-error" id={`${name}-error`}>{msg}</p>;
  };
}

function Section({ title, children, help }: { title: string; children: React.ReactNode; help?: string }) {
  return (
    <fieldset className="card flex flex-col gap-5 p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-lg font-bold" aria-hidden>{title}</h2>
      {help && <p className="-mt-3 text-sm text-muted">{help}</p>}
      {children}
    </fieldset>
  );
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

// ---------------------------------------------------------------------------
export function ListingForm({
  locale, kind, cities, initial = {}, id, existingImage, existingLogo, notice,
}: {
  locale: Locale;
  kind: CreateKind;
  cities: City[];
  initial?: Initial;
  id?: string;
  existingImage?: string | null;
  existingLogo?: string | null;
  notice?: string;
}) {
  const t = getDict(locale);
  const o = t.options;
  const isTournament = kind === "official" || kind === "community";
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string>("");
  const [step, setStep] = useState<"edit" | "preview">("edit");
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [pending, startTransition] = useTransition();
  const [price, setPrice] = useState<string>(initial.is_free === false ? "paid" : initial.is_free === true ? "free" : kind === "group" ? "free" : "");
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  // Either the organizer's own image or one of our ready-made covers
  const savedCover = coverOf(str(initial.image_path));
  const [cover, setCover] = useState<Cover | null>(savedCover);
  const [imageMode, setImageMode] = useState<"upload" | "cover">(savedCover ? "cover" : "upload");
  // Used when a new listing is sent without choosing anything (same image as in the preview)
  const [fallbackCover] = useState<Cover>(() => COVERS[Math.floor(Math.random() * COVERS.length)]);
  const [logo, setLogo] = useState<{ blob: Blob; url: string } | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [cityId, setCityId] = useState<string>(str(initial.city_id));
  const [restored, setRestored] = useState(false);
  const err = useField(errors, t);
  const draftKey = `picklenb:form:${kind}:${id ?? "new"}`;
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // restore once on mount
  useEffect(() => {
    const d = readDraft(draftKey);
    if (!d || !formRef.current) return;
    restore(formRef.current, d.v);
    dirty.current = true;
    const savedChoice = d.v.cover?.[0];
    if (isCover(savedChoice)) {
      setCover(savedChoice);
      setImageMode("cover");
    }
    if (d.v.price_type?.[0]) setPrice(d.v.price_type[0]);
    if (d.v.city_id?.[0] && cities.some((c) => String(c.id) === d.v.city_id[0])) setCityId(d.v.city_id[0]);
    setRestored(true);
  }, [draftKey, cities]);

  const dirty = useRef(false);
  function onUserEdit() {
    dirty.current = true;
    persist();
  }
  function persist() {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (!formRef.current) return;
      try {
        localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), v: serialize(formRef.current) }));
      } catch {
        /* storage full or disabled: autosave is best-effort */
      }
    }, 400);
  }
  // state-driven fields (city, price) are not DOM events on the form
  useEffect(() => {
    if (dirty.current) persist(); // an untouched form is never saved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityId, price, cover, imageMode]);

  function discardDraft() {
    localStorage.removeItem(draftKey);
    window.location.reload();
  }

  const inv = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {});

  const text = (name: string, label: string, opts: { required?: boolean; type?: string; max?: number; min?: number; placeholder?: string; help?: string; inputMode?: "numeric" | "decimal" | "email" | "tel" | "url"; minDate?: string } = {}) => (
    <label className="block">
      <span className="label">
        {label} {!opts.required && <span className="font-normal text-muted">({t.form.optional})</span>}
      </span>
      <input
        name={name}
        type={opts.type ?? "text"}
        required={opts.required}
        maxLength={opts.max}
        minLength={opts.min}
        min={opts.minDate}
        inputMode={opts.inputMode}
        placeholder={opts.placeholder}
        defaultValue={str(initial[name]).slice(0, opts.type === "time" ? 5 : undefined)}
        className="input"
        {...inv(name)}
      />
      {opts.help && <span className="help">{opts.help}</span>}
      {err(name)}
    </label>
  );

  const area = (name: string, label: string, opts: { required?: boolean; max: number; min?: number; rows?: number; help?: string }) => (
    <label className="block">
      <span className="label">
        {label} {!opts.required && <span className="font-normal text-muted">({t.form.optional})</span>}
      </span>
      <textarea
        name={name}
        required={opts.required}
        maxLength={opts.max}
        minLength={opts.min}
        rows={opts.rows ?? 3}
        defaultValue={str(initial[name])}
        className="input"
        {...inv(name)}
      />
      {opts.help && <span className="help">{opts.help}</span>}
      {err(name)}
    </label>
  );

  const pills = (name: string, label: string, values: readonly string[], labels: Record<string, string>, required = true) => (
    <div role="group" aria-labelledby={`${name}-label`}>
      <span id={`${name}-label`} className="label">
        {label} {!required && <span className="font-normal text-muted">({t.form.optional})</span>}
      </span>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <label key={v} className="option-pill">
            <input type="checkbox" name={name} value={v} defaultChecked={arr(initial[name]).includes(v)} className="sr-only" />
            {labels[v] ?? v}
          </label>
        ))}
      </div>
      {err(name)}
    </div>
  );

  const radios = (name: string, label: string, values: readonly string[], labels: Record<string, string>, opts: { required?: boolean; value?: string; onChange?: (v: string) => void } = {}) => (
    <div role="radiogroup" aria-labelledby={`${name}-label`}>
      <span id={`${name}-label`} className="label">
        {label} {opts.required === false && <span className="font-normal text-muted">({t.form.optional})</span>}
      </span>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <label key={v} className="option-pill">
            <input
              type="radio"
              name={name}
              value={v}
              required={opts.required !== false}
              {...(opts.onChange
                ? { checked: opts.value === v, onChange: () => opts.onChange!(v) }
                : { defaultChecked: str(initial[name]) === v })}
              className="sr-only"
            />
            {labels[v] ?? v}
          </label>
        ))}
      </div>
      {err(name)}
    </div>
  );

  const select = (name: string, label: string, values: readonly string[], labels: Record<string, string>, opts: { required?: boolean; placeholder?: string; defaultValue?: string } = {}) => (
    <label className="block">
      <span className="label">
        {label} {!opts.required && <span className="font-normal text-muted">({t.form.optional})</span>}
      </span>
      <select name={name} required={opts.required} defaultValue={str(initial[name]) || opts.defaultValue || ""} className="input" {...inv(name)}>
        {(!opts.defaultValue || !opts.required) && <option value="">{opts.placeholder ?? "—"}</option>}
        {values.map((v) => <option key={v} value={v}>{labels[v] ?? v}</option>)}
      </select>
      {err(name)}
    </label>
  );

  const yesNo = (name: string, label: string) => {
    const def = initial[name] === false ? "no" : "yes";
    return (
      <div role="radiogroup" aria-labelledby={`${name}-label`}>
        <span id={`${name}-label`} className="label">{label}</span>
        <div className="flex gap-2">
          {(["yes", "no"] as const).map((v) => (
            <label key={v} className="option-pill">
              <input type="radio" name={name} value={v} defaultChecked={def === v} className="sr-only" />
              {v === "yes" ? t.form.yes : t.form.no}
            </label>
          ))}
        </div>
      </div>
    );
  };

  const priceBlock = (feeField: string, feeLabel: string) => (
    <div className="flex flex-col gap-4">
      {radios("price_type", t.form.priceType, ["free", "paid"], { free: t.form.free, paid: t.form.paid }, { value: price, onChange: setPrice })}
      {price === "paid" && text(feeField, feeLabel, { required: true, inputMode: "decimal", max: 10 })}
    </div>
  );

  const imageInput = (field: "image" | "logo", label: string, current: string | null | undefined,
    state: { blob: Blob; url: string } | null, setState: (v: { blob: Blob; url: string } | null) => void,
    removed: boolean, setRemoved: (b: boolean) => void) => {
    const shown = state?.url ?? (!removed ? current : null);
    return (
      <div>
        <span className="label">{label} <span className="font-normal text-muted">({t.form.optional})</span></span>
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className={`mb-2 rounded-xl border border-line object-cover ${field === "logo" ? "h-20 w-20 object-contain" : "aspect-[16/9] w-full max-w-sm"}`} />
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-forest-50 file:px-4 file:py-2 file:font-semibold file:text-forest"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const blob = await processImage(f, field === "logo" ? 512 : 1600);
            if (!blob) {
              setErrors((x) => ({ ...x, [field]: "imageType" }));
              e.target.value = "";
              return;
            }
            if (blob.size > 2 * 1024 * 1024) {
              setErrors((x) => ({ ...x, [field]: "imageSize" }));
              return;
            }
            setErrors(({ [field]: _drop, ...rest }) => rest);
            setState({ blob, url: URL.createObjectURL(blob) });
            setRemoved(false);
          }}
        />
        <span className="help">{t.form.imageHelp}</span>
        {shown && (
          <button type="button" className="mt-1 text-sm text-red-700 underline" onClick={() => { setState(null); setRemoved(true); }}>
            {t.form.removeImage}
          </button>
        )}
        {err(field)}
      </div>
    );
  };

  const coverInput = (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label={t.form.coverChoose}>
      {COVERS.map((c) => (
        <label key={c} className="relative cursor-pointer rounded-2xl">
          <input
            type="radio" name="cover" value={c} checked={cover === c} className="peer sr-only"
            onChange={() => { dirty.current = true; setCover(c); }}
          />
          <span className="block overflow-hidden rounded-2xl border-[3px] border-transparent p-0.5 peer-checked:border-forest peer-checked:bg-lime-200 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverSrc(c)} alt="" loading="lazy" className="aspect-[16/9] w-full rounded-xl object-cover" />
            <span className="block px-1 py-1.5 text-sm font-semibold">{t.form.covers[c]}</span>
          </span>
          <span className="absolute right-3 top-3 hidden h-7 w-7 items-center justify-center rounded-full bg-lime font-extrabold text-forest peer-checked:flex" aria-hidden>✓</span>
        </label>
      ))}
    </div>
  );

  const imageSection = (
    <Section title={t.form.imageSection} help={t.form.imageSectionHelp}>
      <div className="grid gap-3 sm:grid-cols-2">
        {([["upload", t.form.imageOwn, t.form.imageOwnHelp], ["cover", t.form.imageCover, t.form.imageCoverHelp]] as const).map(([m, label, help]) => (
          <button
            key={m} type="button" aria-pressed={imageMode === m}
            className={`rounded-xl border-2 p-4 text-left ${imageMode === m ? "border-forest bg-lime-200/40" : "border-line bg-white hover:border-forest/40"}`}
            onClick={() => { dirty.current = true; setImageMode(m); }}
          >
            <span className="block font-bold">{label}</span>
            <span className="mt-0.5 block text-sm text-muted">{help}</span>
          </button>
        ))}
      </div>
      {imageMode === "cover" ? coverInput : imageInput("image", t.form.image, existingImage, image, setImage, removeImage, setRemoveImage)}
    </Section>
  );

  // -------------------------------------------------------------------------
  function collect(): FormData | null {
    const form = formRef.current!;
    // custom checks for checkbox groups (HTML has no "at least one" rule)
    const fd = new FormData(form);
    const groups = isTournament ? ["levels", "categories"] : kind === "club" ? ["levels", "languages"] : ["levels"];
    const local: FieldErrors = {};
    for (const g of groups) if (fd.getAll(g).length === 0) local[g] = "chooseAtLeastOne";
    if (!form.checkValidity() || Object.keys(local).length) {
      setErrors(local);
      setMessage(t.form.fixErrors);
      form.reportValidity();
      return null;
    }
    return fd;
  }

  function showPreview() {
    const fd = collect();
    if (!fd) return;
    const obj: Record<string, unknown> = {};
    for (const key of new Set(fd.keys())) {
      const all = fd.getAll(key).map(String);
      obj[key] = ["levels", "categories", "languages", "services", "usual_days"].includes(key) ? all : all[0] || null;
    }
    obj.kind = kind === "official" ? "official" : "community";
    obj.is_free = obj.price_type !== "paid";
    obj.accepts_new_members = obj.accepts_new_members !== "no";
    obj.city = cities.find((c) => String(c.id) === obj.city_id) ?? null;
    obj.id = id ?? "preview";
    obj.slug = "preview";
    obj.registration_status = obj.registration_status ?? "open";
    obj.updated_at = new Date().toISOString();
    for (const k of ["start_time", "end_time"]) if (obj[k]) obj[k] = `${obj[k]}:00`;
    setErrors({});
    setMessage("");
    setPreview(obj);
    setStep("preview");
    window.scrollTo({ top: 0 });
  }

  function submit(intent: "submit" | "draft") {
    const fd = collect();
    if (!fd) {
      setStep("edit");
      return;
    }
    fd.set("intent", intent);
    // `cover` is in the form data only while the covers are shown
    if (imageMode === "upload" && image) fd.set("image", image.blob, image.blob.type === "image/webp" ? "image.webp" : "image.jpg");
    else if (!id && !fd.get("cover")) fd.set("cover", fallbackCover);
    if (logo) fd.set("logo", logo.blob, logo.blob.type === "image/webp" ? "logo.webp" : "logo.jpg");
    if (imageMode === "upload" && removeImage && !image) fd.set("remove_image", "1");
    if (removeLogo && !logo) fd.set("remove_logo", "1");
    // On success the action redirects, so the local copy is dropped first and
    // written back if the save fails.
    const backup = formRef.current ? serialize(formRef.current) : null;
    localStorage.removeItem(draftKey);
    startTransition(async () => {
      const res = await saveListing(fd).catch(() => ({ ok: false as const, errors: undefined, message: t.form.errorGeneric }));
      if (res && !res.ok) {
        if (backup) {
          try { localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), v: backup })); } catch { /* best-effort */ }
        }
        setErrors(res.errors ?? {});
        setMessage(res.message ?? t.form.errorGeneric);
        setStep("edit");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  const previewImg =
    imageMode === "cover" && cover ? coverSrc(cover)
      : imageMode === "upload" && image ? image.url
        : imageMode === "upload" && removeImage ? null
          : existingImage ?? (savedCover ? coverSrc(savedCover) : id ? null : coverSrc(fallbackCover));
  const previewLogo = logo?.url ?? (removeLogo ? null : existingLogo ?? null);
  const isDraftable = !id || initial.status === "draft";

  return (
    <div>
      {step === "preview" && preview && (
        <div>
          <div className="container-x">
            <div className="rounded-[var(--radius-card)] bg-lime/50 p-4 text-sm text-forest">
              <strong>{t.form.previewTitle}.</strong> {t.form.previewNote}
            </div>
          </div>
          <div className="pointer-events-none select-none" aria-label={t.form.previewTitle}>
            {isTournament ? (
              <TournamentDetail item={preview as unknown as Tournament} locale={locale} preview previewImage={previewImg} />
            ) : kind === "group" ? (
              <GroupDetail item={preview as unknown as Group} locale={locale} preview previewImage={previewImg} />
            ) : (
              <ClubDetail item={preview as unknown as Club} locale={locale} preview previewImage={previewImg} previewLogo={previewLogo} />
            )}
          </div>
          <div className="container-x sticky bottom-0 z-10 flex flex-col gap-2 border-t border-line bg-paper/95 py-4 backdrop-blur sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost" onClick={() => setStep("edit")} disabled={pending}>{t.form.backToEdit}</button>
            <button type="button" className="btn-primary px-6" onClick={() => submit("submit")} disabled={pending}>
              {pending ? t.form.saving : id ? t.form.saveChanges : t.form.submit}
            </button>
          </div>
        </div>
      )}

      <form
        ref={formRef}
        noValidate={false}
        onSubmit={(e) => {
          e.preventDefault();
          showPreview();
        }}
        onInput={onUserEdit}
        onChange={onUserEdit}
        className={`container-x max-w-3xl py-8 ${step === "preview" ? "hidden" : ""}`}
      >
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="kind" value={kind} />
        {id && <input type="hidden" name="id" value={id} />}

        {notice && <p className="mb-4 rounded-xl bg-lime/40 p-3 text-sm text-forest">{notice}</p>}
        {restored && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white p-3 text-sm" role="status">
            <span>{t.form.draftRestored}</span>
            <button type="button" className="font-semibold text-forest underline underline-offset-4" onClick={discardDraft}>{t.form.draftDiscard}</button>
          </div>
        )}
        {message && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{message}</p>}

        <div className="flex flex-col gap-5">
          {/* Basics */}
          <Section title={t.form.sectionBasics}>
            {text("title", isTournament ? t.form.titleTournament : kind === "group" ? t.form.titleGroup : t.form.titleClub, { required: true, min: 3, max: 120 })}
            {area("summary", t.form.summary, { required: true, min: 10, max: 400, help: t.form.summaryHelp })}
            {isTournament && text("organizer_name", t.form.organizer, { required: true, min: 2, max: 120 })}
            {radios("content_lang", t.form.contentLang, ["fr", "en", "bilingual"], o.contentLang, {})}
          </Section>

          {/* Where / when */}
          <Section title={isTournament ? t.form.sectionWhere : t.form.sectionWhere2}>
            <CityPicker
              locale={locale}
              cities={cities}
              name="city_id"
              value={cityId}
              onChange={setCityId}
              label={t.form.city}
              placeholder={t.form.cityPlaceholder}
              noMatch={t.form.cityNoMatch}
              hint={t.form.cityHint}
              error={err("city_id")}
            />
            {isTournament && (
              <>
                {text("venue_name", t.form.venueName, { required: true, min: 2, max: 150 })}
                {text("venue_address", t.form.venueAddress, { required: true, min: 5, max: 200 })}
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("start_date", t.form.startDate, { required: true, type: "date", minDate: id ? undefined : todayNB() })}
                  {text("start_time", t.form.startTime, { required: true, type: "time" })}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("end_date", t.form.endDate, { type: "date" })}
                  {text("end_time", t.form.endTime, { type: "time" })}
                </div>
              </>
            )}
            {kind === "club" && text("address", t.form.address, { required: true, min: 5, max: 200 })}
          </Section>

          {/* Play */}
          <Section title={t.form.sectionPlay}>
            {kind === "club" && radios("court_type", t.form.courtType, COURT_TYPES, o.courtType)}
            {kind === "club" && pills("languages", t.form.languages, LANGUAGES, o.languages)}
            {isTournament && radios("court_type", t.form.courtType, COURT_TYPES, o.courtType)}
            {pills("levels", t.form.levels, LEVELS, o.levels)}
            {isTournament && pills("categories", t.form.categories, CATEGORIES, o.categories)}
            {kind === "group" && (
              <>
                {select("group_type", t.form.groupType, GROUP_TYPES, o.groupType, { required: true, placeholder: t.form.chooseFormat })}
                {select("frequency", t.form.frequency, FREQUENCIES, o.frequency, { required: true, placeholder: t.form.chooseFormat })}
                {radios("group_lang", t.form.groupLang, GROUP_LANGS, o.groupLang)}
              </>
            )}
            {isTournament && priceBlock("entry_fee", t.form.entryFee)}
            {kind === "group" && priceBlock("fee", t.form.groupFee)}
            {isTournament && select("registration_status", t.form.regStatus, REG_STATUSES, o.regStatus, { required: true, defaultValue: "open" })}
            {(kind === "group" || kind === "club") && yesNo("accepts_new_members", t.form.acceptsMembers)}
          </Section>

          {/* Contact */}
          <Section title={t.form.sectionContact} help={t.form.contactHelp}>
            {isTournament && text("registration_url", t.form.registrationUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            {kind === "group" && text("join_url", t.form.joinUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            {kind === "club" && text("join_url", t.form.membershipUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            {kind === "club" && text("website_url", t.form.websiteUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            {kind === "group" && text("facebook_url", t.form.facebookUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {text("contact_email", t.form.contactEmail, { type: "email", inputMode: "email", max: 200 })}
              {text("contact_phone", t.form.contactPhone, { type: "tel", inputMode: "tel", max: 30 })}
            </div>
            {err("contact")}
          </Section>

          {/* Sanction (official only) */}
          {kind === "official" && (
            <Section title={t.form.sectionSanction} help={t.form.sanctionHelp}>
              {text("sanctioning_body", t.form.sanctioningBody, { required: true, min: 2, max: 150, placeholder: "Pickleball Canada" })}
              {text("sanction_proof_url", t.form.sanctionProof, { required: true, type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
            </Section>
          )}

          {imageSection}

          {/* Optional extras */}
          <details className="card group p-5 sm:p-6" open={Object.keys(errors).some((k) => !["title", "summary", "city_id", "levels", "categories", "contact", "end_date", "end_time", "image"].includes(k))}>
            <summary className="cursor-pointer select-none text-lg font-bold text-forest">{t.form.sectionMore}</summary>
            <div className="mt-5 flex flex-col gap-5">
              {kind === "club" && imageInput("logo", t.form.logo, existingLogo, logo, setLogo, removeLogo, setRemoveLogo)}
              {area("details", t.form.details, { max: 4000, rows: 6 })}
              {isTournament && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("registration_deadline", t.form.deadline, { type: "date" })}
                    {text("max_participants", t.form.maxParticipants, { type: "number", inputMode: "numeric" })}
                  </div>
                  {select("format", t.form.format, FORMATS, o.formats, { placeholder: t.form.chooseFormat })}
                  {text("website_url", t.form.websiteUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
                  {text("facebook_url", t.form.facebookUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
                  {area("prizes", t.form.prizes, { max: 500, rows: 2 })}
                  {text("age_categories", t.form.ageCategories, { max: 200 })}
                  {text("dupr_url", t.form.duprUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
                </>
              )}
              {kind === "group" && (
                <>
                  {text("venue_name", t.form.usualVenue, { max: 150 })}
                  {text("venue_address", t.form.usualVenueAddress, { max: 200 })}
                  {pills("usual_days", t.form.usualDays, DAYS, o.days, false)}
                  {text("usual_times", t.form.usualTimes, { max: 120, placeholder: t.form.usualTimesPlaceholder })}
                  {radios("court_type", t.form.courtType, COURT_TYPES, o.courtType, { required: false })}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("member_count", t.form.memberCount, { type: "number", inputMode: "numeric" })}
                    {text("players_wanted", t.form.playersWanted, { type: "number", inputMode: "numeric" })}
                  </div>
                  {text("age_range", t.form.ageRange, { max: 60 })}
                  {text("messenger_url", t.form.messengerUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://m.me/" })}
                  {text("whatsapp_url", t.form.whatsappUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://chat.whatsapp.com/" })}
                  {text("other_url", t.form.otherUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
                </>
              )}
              {kind === "club" && (
                <>
                  {text("facebook_url", t.form.facebookUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://" })}
                  {text("instagram_url", t.form.instagramUrl, { type: "url", inputMode: "url", max: 500, placeholder: "https://instagram.com/" })}
                  {text("court_count", t.form.courtCount, { type: "number", inputMode: "numeric" })}
                  {area("schedule", t.form.schedule, { max: 500, rows: 3 })}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("annual_fee", t.form.annualFee, { inputMode: "decimal", max: 10 })}
                    {text("drop_in_fee", t.form.dropInFee, { inputMode: "decimal", max: 10 })}
                  </div>
                  {text("affiliation", t.form.affiliation, { max: 150 })}
                  {pills("services", t.form.services, SERVICES, o.services, false)}
                </>
              )}
            </div>
          </details>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {isDraftable && (
              <button type="button" className="btn-ghost" onClick={() => submit("draft")} disabled={pending}>
                {pending ? t.form.saving : t.form.saveDraft}
              </button>
            )}
            <button type="submit" className="btn-primary px-6 py-3" disabled={pending}>{t.form.preview}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
