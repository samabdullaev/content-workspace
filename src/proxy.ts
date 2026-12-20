import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, isLocale, localeFromAcceptLanguage, type Locale } from "@/lib/i18n/config";
import { updateSession } from "@/lib/supabase/proxy";

const YEAR = 60 * 60 * 24 * 365;

function remember(response: NextResponse, locale: Locale) {
  response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // /en switches the UI to English and goes to the English landing page (or ?next=).
  if (path === "/en") {
    const url = request.nextUrl.clone();
    const next = url.searchParams.get("next");
    url.pathname = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
    url.search = "";
    return remember(NextResponse.redirect(url), "en");
  }

  // /uz?next=/login switches to Uzbek and stays where the switch was clicked (sign-in page).
  if (path === "/uz" && request.nextUrl.searchParams.get("next")) {
    const url = request.nextUrl.clone();
    const next = url.searchParams.get("next")!;
    url.pathname = next.startsWith("/") && !next.startsWith("//") ? next : "/uz";
    url.search = "";
    return remember(NextResponse.redirect(url), "uz");
  }

  // Uzbek readers who open the English landing page get the Uzbek one (switch back with /en).
  if (path === "/" && request.cookies.get(LOCALE_COOKIE)?.value === "uz") {
    const url = request.nextUrl.clone();
    url.pathname = "/uz";
    return NextResponse.redirect(url);
  }

  // /uz is the Uzbek landing page: visiting it switches the whole app to Uzbek. On a first visit, follow the
  // browser (Uzbek or Russian → Uzbek). The cookie goes on the request too, so this very page renders in it.
  const current = request.cookies.get(LOCALE_COOKIE)?.value;
  const chosen: Locale | null = path === "/uz" ? "uz" : isLocale(current) ? null : localeFromAcceptLanguage(request.headers.get("accept-language"));
  if (chosen) request.cookies.set(LOCALE_COOKIE, chosen);
  const response = await updateSession(request);
  return chosen ? remember(response, chosen) : response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|_vercel|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm)$).*)",
  ],
};
