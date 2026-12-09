import "server-only";
import { site } from "@/config/site";

// IndexNow tells Bing (and the other engines that share it) right away that a page changed.
// The key is public on purpose: it is served at /<key>.txt to prove we own the site.
const KEY = "1f0db514c029f1561762fe84b9900750";

/** Pings IndexNow for site paths like "/fr/tournaments/x". Production only; never throws. */
export async function pingIndexNow(paths: string[]) {
  if (process.env.VERCEL_ENV !== "production" || !paths.length) return;
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(site.url).host,
        key: KEY,
        keyLocation: `${site.url}/${KEY}.txt`,
        urlList: [...new Set(paths)].map((p) => `${site.url}${p}`),
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok && res.status !== 202) console.error("indexnow", res.status);
  } catch (e) {
    console.error("indexnow", e instanceof Error ? e.message : e);
  }
}
