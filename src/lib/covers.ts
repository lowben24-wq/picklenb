// Ready-made images for listings without a photo or poster. They live in
// public/covers; a chosen one is stored in image_path as "template/<name>".
export const COVERS = ["ligne", "raquettes", "filet", "vol", "terrain", "balles"] as const;
export type Cover = (typeof COVERS)[number];

const PREFIX = "template/";

export const isCover = (v: unknown): v is Cover => COVERS.includes(v as Cover);
export const coverPath = (c: Cover) => `${PREFIX}${c}`;
export const coverSrc = (c: Cover) => `/covers/${c}.webp`;

/** The chosen cover, or null for an uploaded file / no image. */
export function coverOf(path: string | null | undefined): Cover | null {
  const name = path?.startsWith(PREFIX) ? path.slice(PREFIX.length) : null;
  return isCover(name) ? name : null;
}

/** True when image_path points to a file in our storage (not a cover). */
export const isUploadedFile = (path: unknown): path is string =>
  typeof path === "string" && path !== "" && !path.startsWith(PREFIX);

/** Stable pick, so a listing without an image always shows the same cover. */
export function autoCover(id: string): Cover {
  let h = 0;
  for (const ch of id) h = (h * 133 + ch.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}
