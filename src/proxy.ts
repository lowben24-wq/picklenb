import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const LOCALES = ["en", "fr"];
const PRIVATE = /^\/(en|fr)\/(account|admin|create\/|mfa)/;

function preferredLocale(request: NextRequest): string {
  const cookie = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookie && LOCALES.includes(cookie)) return cookie;
  const accept = request.headers.get("accept-language") ?? "";
  const first = accept.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("fr") ? "fr" : "en";
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const seg = pathname.split("/")[1];

  // Paths without a locale prefix → redirect to the visitor's language.
  if (!LOCALES.includes(seg)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    return NextResponse.redirect(url);
  }

  if (PRIVATE.test(pathname)) {
    return updateSession(request);
  }
  return NextResponse.next();
}

export const config = {
  // Skip API/auth handlers, Next internals and files with an extension.
  matcher: ["/((?!api|auth|og|_next|.*\..*).*)"],
};
