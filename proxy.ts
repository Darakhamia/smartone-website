import { NextResponse, type NextRequest } from "next/server";
import {
  COUNTRY_COOKIE,
  LANG_COOKIE,
  MARKET_HEADER,
  PREF_COOKIE_MAX_AGE,
  getCountry,
  isCountryCode,
  isLang,
  marketForPath,
  type CountryCode,
  type Lang,
} from "@/lib/countries";

/* Two jobs, both about which market a page is shown as.

   1. A link that names the market: ?country=es (and, where the country has
      more than one language, &lang=uk). Ads and mailings point at any page
      with it – smartoneglobal.com/?country=es&lang=es – so the visitor lands
      in their market without the region picker. It counts as their choice:
      so_country (and so_lang) are written exactly as the picker writes them,
      so the rest of the visit stays in that market, and the page itself is
      rendered with them already. The parameters stay in the URL (with the
      campaign's utm_* and gclid); every page's canonical is the clean URL.
      An unknown country is ignored; a language the country doesn't offer is
      ignored. lang works only together with country.

   2. Market pages (/malta/*) render as their market whatever so_country says
      – see marketForPath() in lib/countries.ts. Server components can't see
      the path, so the market goes to them as a request header. Nothing is
      written to the visitor for this. On these paths the header is always set
      from the path, never passed through from the browser; leads take their
      market from the page path (app/api/leads/route.ts), not from it.

   The matcher keeps everything else – pages without ?country=, the API and
   static files – out of here. */

export const COUNTRY_PARAM = "country";
export const LANG_PARAM = "lang";

function linkPreference(params: URLSearchParams): { country: CountryCode; lang: Lang | null } | null {
  const code = params.get(COUNTRY_PARAM)?.trim().toLowerCase();
  if (!isCountryCode(code)) return null;
  const lang = params.get(LANG_PARAM)?.trim().toLowerCase();
  return { country: code, lang: isLang(lang) && getCountry(code).languages.includes(lang) ? lang : null };
}

export function proxy(request: NextRequest) {
  const pref = linkPreference(request.nextUrl.searchParams);
  // the page rendered for this very request already sees the new choice
  if (pref) {
    request.cookies.set(COUNTRY_COOKIE, pref.country);
    if (pref.lang) request.cookies.set(LANG_COOKIE, pref.lang);
  }

  const headers = new Headers(request.headers);
  const market = marketForPath(request.nextUrl.pathname);
  if (market) headers.set(MARKET_HEADER, market);
  else headers.delete(MARKET_HEADER);

  const response = NextResponse.next({ request: { headers } });
  if (pref) {
    // the same cookie the picker writes (components/country/country-context.tsx)
    const options = { path: "/", maxAge: PREF_COOKIE_MAX_AGE, sameSite: "lax" as const };
    response.cookies.set(COUNTRY_COOKIE, pref.country, options);
    if (pref.lang) response.cookies.set(LANG_COOKIE, pref.lang, options);
  }
  return response;
}

export const config = {
  matcher: [
    "/malta/:path*",
    {
      source: "/((?!api|_next/static|_next/image|.*\\..*).*)",
      has: [{ type: "query", key: "country" }],
    },
  ],
};
