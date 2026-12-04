import "server-only";
import { revalidatePath } from "next/cache";
import type { Locale } from "@/config/site";
import { listingPath, type ListingType } from "./listings";

/** Refreshes cached public pages after a listing changes. */
export function revalidateListing(type: ListingType, slug: string) {
  for (const l of ["en", "fr"] as Locale[]) {
    revalidatePath(listingPath(l, type, slug));
    revalidatePath(`/${l}`);
  }
}
