// Server-side validation of listing forms. The database re-checks the same
// rules with CHECK constraints, so a bypassed form can never store bad data.
import type { Dict } from "@/i18n";
import {
  CATEGORIES, COURT_TYPES, DAYS, FORMATS, FREQUENCIES, GROUP_LANGS, GROUP_TYPES, LANGUAGES, LEVELS,
  REG_STATUSES, SERVICES, type CreateKind,
} from "./listings";

export type ErrKey = keyof Dict["errors"] | "chooseAtLeastOne";
export type FieldErrors = Record<string, ErrKey>;
type Row = Record<string, unknown>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

class Validator {
  errors: FieldErrors = {};
  row: Row = {};
  constructor(private fd: FormData) {}

  raw(name: string) {
    const v = this.fd.get(name);
    return typeof v === "string" ? v.replace(/\u0000/g, "").trim() : "";
  }

  text(name: string, o: { required?: boolean; min?: number; max: number }) {
    const v = this.raw(name).replace(/\r\n/g, "\n");
    if (!v) {
      if (o.required) this.errors[name] = "required";
      this.row[name] = null;
      return null;
    }
    if (o.min && v.length < o.min) this.errors[name] = "tooShort";
    if (v.length > o.max) this.errors[name] = "tooLong";
    this.row[name] = v;
    return v;
  }

  url(name: string, required = false) {
    let v = this.raw(name);
    if (!v) {
      if (required) this.errors[name] = "required";
      this.row[name] = null;
      return null;
    }
    if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
    try {
      const u = new URL(v);
      if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".") || v.length > 500 || /[\s<>"]/.test(v)) {
        throw new Error("bad");
      }
      this.row[name] = u.toString();
      return this.row[name] as string;
    } catch {
      this.errors[name] = "invalidUrl";
      this.row[name] = null;
      return null;
    }
  }

  email(name: string) {
    const v = this.raw(name).toLowerCase();
    if (!v) return (this.row[name] = null);
    if (!EMAIL.test(v) || v.length > 200) this.errors[name] = "invalidEmail";
    return (this.row[name] = v);
  }

  phone(name: string) {
    const v = this.raw(name);
    if (!v) return (this.row[name] = null);
    if (v.length > 30 || !/^[+()\d\s.-]{7,}$/.test(v)) this.errors[name] = "invalidNumber";
    return (this.row[name] = v);
  }

  int(name: string, o: { required?: boolean; min: number; max: number }) {
    const v = this.raw(name);
    if (!v) {
      if (o.required) this.errors[name] = "required";
      return (this.row[name] = null);
    }
    const n = Number(v);
    if (!Number.isInteger(n) || n < o.min || n > o.max) this.errors[name] = "invalidNumber";
    return (this.row[name] = Number.isFinite(n) ? n : null);
  }

  money(name: string, required = false) {
    const v = this.raw(name).replace(",", ".").replace(/\$/g, "");
    if (!v) {
      if (required) this.errors[name] = "feeRequired";
      return (this.row[name] = null);
    }
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 100000) this.errors[name] = "invalidNumber";
    return (this.row[name] = Number.isFinite(n) ? Math.round(n * 100) / 100 : null);
  }

  date(name: string, required = false) {
    const v = this.raw(name);
    if (!v) {
      if (required) this.errors[name] = "required";
      return (this.row[name] = null);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) this.errors[name] = "invalidDate";
    return (this.row[name] = v);
  }

  time(name: string, required = false) {
    const v = this.raw(name);
    if (!v) {
      if (required) this.errors[name] = "required";
      return (this.row[name] = null);
    }
    if (!/^\d{2}:\d{2}(:\d{2})?$/.test(v)) this.errors[name] = "invalidDate";
    return (this.row[name] = v.slice(0, 5));
  }

  oneOf(name: string, values: readonly string[], required = true) {
    const v = this.raw(name);
    if (!v) {
      if (required) this.errors[name] = "required";
      return (this.row[name] = null);
    }
    if (!values.includes(v)) this.errors[name] = "required";
    return (this.row[name] = v);
  }

  many(name: string, values: readonly string[], required = true) {
    const v = [...new Set(this.fd.getAll(name).map(String))].filter((x) => values.includes(x));
    if (required && v.length === 0) this.errors[name] = "chooseAtLeastOne";
    this.row[name] = v.length ? v : required ? [] : null;
    return v;
  }

  yesNo(name: string) {
    const v = this.raw(name);
    if (v !== "yes" && v !== "no") this.errors[name] = "required";
    return (this.row[name] = v === "yes");
  }

  freeOrPaid(feeField: string) {
    const v = this.raw("price_type");
    if (v !== "free" && v !== "paid") this.errors.price_type = "required";
    const isFree = v !== "paid";
    this.row.is_free = isFree;
    if (isFree) this.row[feeField] = null;
    else this.money(feeField, true);
  }

  city() {
    const n = Number(this.raw("city_id"));
    if (!Number.isInteger(n) || n < 1) this.errors.city_id = "required";
    this.row.city_id = n;
  }

  requireOneOf(fields: string[], errorField: string) {
    if (!fields.some((f) => this.row[f])) this.errors[errorField] = "contactRequired";
  }
}

/** Validates a listing form. Returns the DB row (without owner/status/slug/image). */
export function validateListing(kind: CreateKind, fd: FormData) {
  const v = new Validator(fd);
  v.text("title", { required: true, min: 3, max: 120 });
  v.text("summary", { required: true, min: 10, max: 400 });
  v.text("details", { max: 4000 });
  v.city();
  v.many("levels", LEVELS);
  v.oneOf("content_lang", ["en", "fr", "bilingual"]);
  v.email("contact_email");
  v.phone("contact_phone");

  if (kind === "official" || kind === "community") {
    v.row.kind = kind;
    v.text("organizer_name", { required: true, min: 2, max: 120 });
    v.text("venue_name", { required: true, min: 2, max: 150 });
    v.text("venue_address", { required: true, min: 5, max: 200 });
    const start = v.date("start_date", true);
    v.time("start_time", true);
    const end = v.date("end_date");
    if (start && end && end < start) v.errors.end_date = "endBeforeStart";
    v.time("end_time");
    v.date("registration_deadline");
    v.oneOf("court_type", COURT_TYPES);
    v.many("categories", CATEGORIES);
    v.freeOrPaid("entry_fee");
    v.oneOf("registration_status", REG_STATUSES);
    v.url("registration_url");
    v.int("max_participants", { min: 2, max: 5000 });
    v.oneOf("format", FORMATS, false);
    v.url("website_url");
    v.url("facebook_url");
    v.text("prizes", { max: 500 });
    v.text("age_categories", { max: 200 });
    v.url("dupr_url");
    v.requireOneOf(["registration_url", "contact_email", "contact_phone"], "contact");
    if (kind === "official") {
      v.text("sanctioning_body", { required: true, min: 2, max: 150 });
      v.url("sanction_proof_url", true);
    } else {
      v.row.sanctioning_body = null;
      v.row.sanction_proof_url = null;
    }
  } else if (kind === "group") {
    v.oneOf("group_type", GROUP_TYPES);
    v.oneOf("frequency", FREQUENCIES);
    v.oneOf("group_lang", GROUP_LANGS);
    v.freeOrPaid("fee");
    v.yesNo("accepts_new_members");
    v.url("join_url");
    v.text("venue_name", { max: 150 });
    v.text("venue_address", { max: 200 });
    v.int("member_count", { min: 0, max: 10000 });
    v.int("players_wanted", { min: 0, max: 1000 });
    v.many("usual_days", DAYS, false);
    v.text("usual_times", { max: 120 });
    v.oneOf("court_type", COURT_TYPES, false);
    v.text("age_range", { max: 60 });
    v.url("facebook_url");
    v.url("messenger_url");
    v.url("whatsapp_url");
    v.url("other_url");
    v.requireOneOf(
      ["join_url", "contact_email", "contact_phone", "facebook_url", "messenger_url", "whatsapp_url"],
      "contact",
    );
  } else {
    v.text("address", { required: true, min: 5, max: 200 });
    v.oneOf("court_type", COURT_TYPES);
    v.many("languages", LANGUAGES);
    v.yesNo("accepts_new_members");
    v.url("join_url");
    v.url("website_url");
    v.url("facebook_url");
    v.url("instagram_url");
    v.int("court_count", { min: 1, max: 200 });
    v.text("schedule", { max: 500 });
    v.money("annual_fee");
    v.money("drop_in_fee");
    v.text("affiliation", { max: 150 });
    v.many("services", SERVICES, false);
    v.requireOneOf(["join_url", "contact_email", "contact_phone", "website_url"], "contact");
  }

  return { row: v.row, errors: v.errors, ok: Object.keys(v.errors).length === 0 };
}

/** Checks the magic bytes of an uploaded image (never trust the file name / MIME). */
export function sniffImage(buf: Uint8Array): "image/webp" | "image/jpeg" | "image/png" | null {
  if (buf.length > 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "image/webp";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  return null;
}
