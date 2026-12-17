import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/* Origin of the contact-form endpoint (see LEAD_ENDPOINT in lib/links.ts).
   next.config.ts can't import from lib – it is evaluated before the TS path
   aliases exist – so the origin is repeated here. If it changes there, change
   it here too, or the only form on the site stops submitting. */
const LEAD_ORIGIN = "https://smartone-lead-form.vercel.app";

/* HTTPS is live and verified on smartoneglobal.com and www (checked
   18.11.2026), and build args can't be set on the host, so HSTS is on by
   default. One year, deliberately without includeSubDomains and preload: a
   subdomain still on plain HTTP would be locked out, and the preload list is
   close to impossible to leave. Browsers ignore the header on a plain-HTTP
   response, so sending it there is harmless – it takes hold on the first
   HTTPS visit. ENABLE_HSTS=0 as a build arg switches it off again. */
const hsts = process.env.ENABLE_HSTS !== "0";

/* Google Tag Manager and the tags it is meant to carry: GA4, the Google Ads
   conversion tag and the Meta pixel.

   Every system is named here rather than googletagmanager.com alone. A tag
   added through the GTM interface is still an ordinary third-party script –
   the browser checks the origin the script came from, not who injected it – so
   a container that is allowed while the tags inside it are not would load and
   then fail silently, with the breakage visible only in the console.

   These are allowances, not loads. The container is requested only by
   lib/tags.ts, only after the visitor switches on Analytics or Marketing, and
   only once GTM_ENABLED there is true – an allowance here never makes
   anything load on its own.

   *.g.doubleclick.net and www.google.com in connect-src cover GA4 with Google
   Signals (stats.g.doubleclick.net) and Enhanced Conversions; the GTM check in
   a clean browser should still show no CSP violations in the console before
   the container goes live.

   The Google Ads conversion tag also loads a script from
   googleads.g.doubleclick.net and reports to ad.doubleclick.net (Nadya's
   list, 22.10). Its other calls – googleads.g.doubleclick.net in connect-src
   and img-src, www.google.com in both – are already covered by the entries
   above. It can also send the conversion with fetch rather than a script
   (www.googleadservices.com/pagead/conversion/…, which may hand over to
   www.google.com/pagead/1p-conversion/…), hence www.googleadservices.com in
   connect-src too (Nadya, 02.11).

   GA4 itself now sends its hits to analytics.google.com/g/collect – the bare
   host, which *.analytics.google.com does not cover – so until 17.12.2026
   the browser blocked every GA4 hit (page views, scrolls, in-site
   navigation) while the container, Ads and the pixel worked. It is listed in
   connect-src and img-src. With consent, the Ads tag also loads a pixel from
   ad.doubleclick.net/ccm/s/collect (img-src).

   td.doubleclick.net is deliberately absent: it is needed only by the Ads
   remarketing tag, for syncing audiences through an iframe, and audiences are
   not being collected. If that changes it goes in frame-src. */
const GTM = "https://www.googletagmanager.com";
const TAG_SCRIPT = [
  GTM,
  "https://www.googleadservices.com",
  "https://googleads.g.doubleclick.net",
  "https://connect.facebook.net",
];
const TAG_CONNECT = [
  GTM,
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://*.g.doubleclick.net",
  "https://ad.doubleclick.net",
  "https://www.googleadservices.com",
  "https://www.google.com",
  "https://www.facebook.com",
];
const TAG_IMG = [
  GTM,
  "https://*.google-analytics.com",
  "https://analytics.google.com",
  "https://*.analytics.google.com",
  "https://ad.doubleclick.net",
  "https://www.google.com",
  "https://*.g.doubleclick.net",
  "https://www.facebook.com",
];

/* No nonce: a nonce has to be generated per request, which means every page
   renders dynamically (see the Next CSP guide) – that would undo the static
   generation this marketing site depends on, and the region gate was already
   moved out of a proxy for exactly that reason. 'unsafe-inline' covers Next's
   own hydration scripts, and GTM's loader needs it too; a locked base-uri /
   object-src / frame-ancestors is the proportionate trade.

   frame-ancestors stays 'none', and X-Frame-Options below stays DENY. GTM's
   Preview mode loads the site inside an iframe on tagassistant.google.com and
   will not connect while either is in place: relaxing BOTH (they are separate
   headers and some browsers honour the older one) is a deliberate, temporary
   step for whoever is debugging the container, not something to leave on.

   Adding any further embed – a review widget, a video – means adding its
   origins here AND updating /cookies. Those two move together. */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TAG_SCRIPT.join(" ")}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${TAG_IMG.join(" ")}`,
  "font-src 'self'",
  `connect-src 'self' ${LEAD_ORIGIN} ${TAG_CONNECT.join(" ")}${isDev ? " ws: wss:" : ""}`,
  `form-action 'self' ${LEAD_ORIGIN}`,
  `frame-src ${GTM}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(hsts ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "geolocation=(), camera=(), microphone=(), payment=(), usb=()",
  },
  ...(hsts ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

/* The Webflow site this replaced used different paths, and those are the URLs
   sitting in Google's index today – all of them now 404. A permanent redirect
   keeps the visitor and hands the ranking to the new page instead of losing
   both. Keep these long after launch: old URLs take months to age out of an
   index, and they stay in other people's links and bookmarks for longer.

   Only paths with a genuine equivalent are listed. The old GovTech pages
   (/government, /smartone-dms, /smartone-tms, /smartone-track-trace) have no
   counterpart here and are deliberately left to 404: pointing them at the
   homepage would be a soft 404 to a search engine and a dead end to a reader. */
const legacyRedirects = [
  { source: "/smartone-click", destination: "/click", permanent: true },
  { source: "/smartone-bank", destination: "/product/terminals", permanent: true },
  { source: "/smartone-merchant-portal", destination: "/merchant-portal", permanent: true },
  { source: "/smartone-about-company", destination: "/about", permanent: true },
];

/* www → bare domain, one hop and always to https://, so http://www lands on
   the canonical URL directly. Matched on the Host header, so it can only fire
   for www and can't loop: the target host never matches it. It runs before the
   legacy redirects, so /smartone-bank on www goes www → bare → new path.

   http → https is NOT done here. Next can't see the original scheme: when the
   proxy in front (LiteSpeed) doesn't send X-Forwarded-Proto, Next fills it in
   from its own plain-HTTP socket, so every request would look like http and a
   scheme redirect would loop on HTTPS too. That redirect belongs in the
   hosting panel (force HTTPS) or in LiteSpeed itself. */
const hostRedirects = [
  {
    source: "/:path*",
    has: [{ type: "host" as const, value: "www.smartoneglobal.com" }],
    destination: "https://smartoneglobal.com/:path*",
    statusCode: 301 as const,
  },
];

/* The blog covers go out as /blog/img/<file>?v=<hash of the cover files>
   (lib/blog/covers.json, written by scripts/blog-covers.mjs). The optimised
   images are cached for four hours under their URL – in browsers, and in
   link previews for longer – so covers redrawn under the same names kept
   showing the old pictures; a new hash is a new URL. Next 16 optimises a
   local image with a query string only when it matches a pattern: the
   covers with exactly the current version, and every other local image, as
   before, without a query string. */
const COVER_VERSION: string = JSON.parse(readFileSync(join(process.cwd(), "lib/blog/covers.json"), "utf8")).v;

const nextConfig: NextConfig = {
  // Standalone output for the Docker image deployed via Coolify
  output: "standalone",
  // Don't advertise the framework or its version (X-Powered-By: Next.js)
  poweredByHeader: false,
  /* React's <ViewTransition> on route changes – the blog's animated
     navigation (topic switch, opening an article). Only navigations that
     carry the "blog" transition type animate; every other page changes as
     before. See "Blog: animated navigation" in app/globals.css. */
  experimental: {
    viewTransition: true,
  },
  images: {
    localPatterns: [
      { pathname: "/**", search: "" },
      { pathname: "/blog/img/*-1200x630.png", search: `?v=${COVER_VERSION}` },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [...hostRedirects, ...legacyRedirects];
  },
};

export default nextConfig;
