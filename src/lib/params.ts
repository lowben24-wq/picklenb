export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads one query param, keeping it only if it matches the allowed values (or a safe pattern). */
export function pick(
  sp: Record<string, string | string[] | undefined>,
  key: string,
  allowed?: readonly string[],
): string | undefined {
  const raw = sp[key];
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  if (!v || v.length > 80) return undefined;
  if (allowed) return allowed.includes(v) ? v : undefined;
  return /^[a-z0-9.+-]+$/i.test(v) ? v : undefined;
}

export function pageNum(sp: Record<string, string | string[] | undefined>) {
  const n = Number(pick(sp, "page"));
  return Number.isInteger(n) && n > 0 && n < 1000 ? n : 1;
}
