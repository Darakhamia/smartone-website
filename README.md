# SmartOne website

Marketing website for SmartOne — an all-in-one POS device (card terminal +
fiscal register + receipt printer) with a merchant portal that shows every fee
in plain euros.

## Stack

- [Next.js](https://nextjs.org) (App Router, TypeScript)
- Tailwind CSS v4
- Self-hosted fonts via Fontsource (Inter, IBM Plex Mono)
- Brand color: `#5A19B5` (design tokens in `app/globals.css`)

## Local development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
```

## Deployment (Coolify)

The repo ships a multi-stage `Dockerfile` that builds a standalone Next.js
server (`output: "standalone"` in `next.config.ts`).

1. In Coolify create a new **Application** from this Git repository.
2. Build pack: **Dockerfile** (auto-detected from the repo root).
3. Port: **3000** (exposed by the image).
4. Attach the domain — `smartoneglobal.com` — and let Coolify issue the
   Let's Encrypt certificate and redirect HTTP → HTTPS.
5. Deploy. No database is required.

The canonical domain is **smartoneglobal.com**. It is the built-in default, so
production needs no environment variable to get the right absolute URLs in
`robots.txt`, `sitemap.xml`, canonical/OG tags and JSON-LD.

### Build arguments

Both values below are resolved during `next build`, so they must be set as
Docker **build** arguments. Setting them as runtime environment variables in
Coolify has no effect and fails silently: `NEXT_PUBLIC_*` is inlined into the
client bundle, and the `headers()` in `next.config.ts` is compiled into
`.next/routes-manifest.json`. Changing either one needs a **rebuild**, not a
restart.

| Build arg | Purpose |
| --- | --- |
| `ENABLE_HSTS` | On by default (HTTPS is live on the production domain): `Strict-Transport-Security: max-age=31536000` — one year, no includeSubDomains, no preload — and `upgrade-insecure-requests` in the CSP. Set to `0` only for a build served over plain HTTP. |
| `NEXT_PUBLIC_SITE_URL` | Overrides the canonical origin. Only for a staging build that should advertise itself (e.g. `https://staging.example.com`) instead of the production domain. Leave unset in production. An empty value falls back to the canonical domain. |

### Security headers

`next.config.ts` sends a CSP plus `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy` and `Permissions-Policy`, and disables `X-Powered-By`.

The CSP allows the contact-form endpoint (`LEAD_ENDPOINT` in `lib/links.ts`)
in `connect-src` and `form-action`, plus Google Tag Manager and the tags it
carries (GA4, Google Ads, the Meta pixel). Those tags load only on consent —
see "Cookie consent" below. **Adding any other embed — a Trustpilot widget,
an external video — means adding its origins to the CSP _and_ updating
`/cookies`** (and, for anything that sets a cookie, gating it behind consent).
The two have to move together, or the published cookie policy stops being
true.

### Leads to Telegram

Until a CRM is chosen, every form on the site – `/contact`, and the call-back
form behind the homepage's Get started and Talk to us buttons – is posted by the
server (`POST /api/leads`) to the team's Telegram group through a bot
(`lib/telegram.ts`). Nothing is stored on the site. `/contact` still posts to
its original endpoint as well.

The bot is @s1lead_bot, the group "SmartOne Leads Web". The site's hosting
has no environment variables to set, so the bot's token and the group's id
are in `lib/telegram.ts` – the token scrambled, since this repository is
public; the comment there says how to replace it if it is ever revoked.
`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, if a host sets them, take
precedence.

If a message can't be sent, the visitor sees an error with the email address
to write to instead, and the lead is written to the server log. When the CRM
is chosen, send leads there from `app/api/leads/route.ts` (`TODO(crm)`).

### Cookie consent

The notice (`components/legal/cookie-notice.tsx`) has three categories:
Necessary (always on), Analytics (GA4 + Google Signals) and Marketing (Google
Ads + Enhanced Conversions, the Meta pixel, `so_first_touch`). The answer is
stored in `so_cookie_consent` (`lib/consent.ts`); nothing from Google or Meta —
not even `gtm.js` — loads before it, and nothing at all after Decline.
"Cookie settings" in the footer reopens the panel; switching a category off
deletes what it stored. Inside GTM, every tag must require its category
(Consent Mode signals for Google tags, the `so_consent` event's
`consent_marketing` value for the Meta pixel). A sent enquiry pushes
`generate_lead` with `lead_source` (`contact`, `get_started`, `talk_to_us`),
and SHA-256-hashed email and phone (`user_data`, `meta_user_data`) only when
Marketing is on.

Google Tag Manager (container `GTM-KX26FGG5`) is switched on by
`GTM_ENABLED` in `lib/tags.ts` — a code constant rather than a build variable,
so it works the same on any host; `false` takes every tag off the site. Run
this check in a clean browser profile whenever tags in the container change:

1. Before answering the notice: no requests to Google or Meta, only `so_*`
   cookies.
2. Decline: still nothing from Google or Meta.
3. Analytics only: `_ga` and `_ga_SBS327285V` appear, no advertising requests.
4. Analytics off again: those cookies are gone.
5. `/contact`: the form works whatever the choice.
6. No CSP violations in the console at any step.

## Blog

`/blog`, `/blog/page/<n>`, `/blog/topic/<slug>` and `/blog/<slug>`. Articles
arrive from Nadya as standalone HTML (`Landing/blog/for-david/<slug>.html`) and
are imported, text untouched, into `lib/blog/content/`:

    node scripts/blog-import.mjs <folder with the .html files>

- **Publication** — `lib/blog/posts.ts`. An article goes out at midnight Malta
  time on its own `datePublished`, so it can be deployed ahead. `HOLD` keeps
  one out (a 404, out of lists, sitemap and links) until its line is removed.
  To move a launch date, change it everywhere in the article's JSON:
  `datePublished` / `dateModified`, the same two in `jsonLd` and the `<time>`
  (with its text) in `html`. The first seven went out on 17.12.2026 — Nadya's
  files carry 18.12; a re-import of one of them must keep 17.12 (or its
  translations drop out, see below).
- **Spanish and Malta articles** (Nadya's `ES-VERSIONS`, 20.12.2026) — in
  `lib/blog/posts.ts`. `VERSIONS`: an English article's Spanish version (own
  slug, written by Nadya, not translated); a Spanish reader gets the version
  in the lists, in links and on the English address (redirect), and the two
  are hreflang alternates. `versions` on a topic does the same for topics.
  `ENGLISH_ONLY`: Malta's own-rules articles — never translated, listed only
  in English. An article written only in Spanish (`lang` es, no English) is
  listed only in Spanish and is its own hreflang x-default.
- **llms.txt** — `app/llms.txt/route.ts`; its Blog section lists the live
  articles by itself.
- **Motion** — navigations from blog links carry the transition type `blog`
  (`transitionTypes` on the links; `router.push` for links inside the article
  HTML) and animate as view transitions (`experimental.viewTransition` in
  `next.config.ts`, CSS under "Blog: animated navigation" in
  `app/globals.css`): the heading and grid hand over, a card on both lists
  glides to its place, the topic pill slides, the article rises in. Back and
  forward and the rest of the site are untouched. A page opened from outside
  gets an entrance instead (`.blog-rise`, article.css), which
  `components/motion-gate.tsx` switches off after the first in-site
  navigation. Everything respects `prefers-reduced-motion`.
- **Covers** — `public/blog/img/<slug>-1200x630.png`, made by
  `node scripts/blog-covers.mjs [slug…]` (needs Playwright with Chromium):
  the topic and a short headline on the brand panel, a photo from the site or
  a tinted field, and one card with something from the article. A new
  article needs its entry in `COVERS` there. No terminal on a cover – every
  country sees it, and each country is shown only its own model. Each run
  also rewrites `lib/blog/covers.json` (one hash over all covers): the site
  serves a cover as `…png?v=<hash>`, so a redrawn cover is a new URL and
  browsers and link previews fetch it at once instead of keeping the old one
  for hours.
  Commit it with the images (`--versions` rewrites only that file).
- **Translations** — `lib/blog/content/<slug>.<lang>.json`, the same shape as
  the article (es, uk, ru of the seven English articles since 17.12.2026). An
  article keeps one URL: a reader whose language has a translation gets it
  there (`localize` in `lib/blog/posts.ts`), with its own cover
  (`<slug>-<lang>-1200x630.png`, texts in `scripts/blog-covers.i18n.json`).
  Canonical, sitemap and llms.txt stay with the original. After adding or
  removing one, run `node scripts/blog-index.mjs`. A translation shows only
  while its `dateModified` matches the article's: re-importing a corrected
  article with a new date takes its translations off until they are redone,
  and the import lists them. Topic names in other languages: `translations`
  in `TOPICS`.
- **Links from the site** — `GUIDES` in `components/blog/blog-guides.tsx`
  (max. three a page; only live articles show). Menu and footer get "Blog" once
  the first article is out.
- **Local check** — `SO_BLOG_NOW=2026-12-18T09:00:00+01:00 npm start` moves the
  clock, `SO_BLOG_PREVIEW=1` shows held articles. Neither can be set on the
  host.
- **IndexNow** — key file `public/c5fc3e21bb409a55d9ee5ced770ef950.txt`. Send
  new URLs with
  `curl -X POST https://api.indexnow.org/indexnow -H 'Content-Type: application/json' -d '{"host":"smartoneglobal.com","key":"c5fc3e21bb409a55d9ee5ced770ef950","urlList":["https://smartoneglobal.com/blog/<slug>"]}'`.

## Structure

- `app/page.tsx` — homepage, composed of section blocks in `components/home/`
- `app/{product,pricing,industries,about,case-studies,contact,login}` — stub
  pages to be filled in next iterations
- `components/home/proof.tsx` — case-studies block, hidden behind
  `SHOW_PROOF = false` until real customer stories exist (real photos and
  quotes only — no fabricated testimonials)

### TODOs before launch

- Force HTTPS (http → https, 301) in the hosting panel or LiteSpeed – the app
  can't see the original scheme, so it can't do this itself (see
  `hostRedirects` in `next.config.ts`)
- Confirm the Paynetics wording in `/imprint` and the footer disclaimer with
  the partner, and have the legal texts read by Maltese counsel
- Real sales phone number on `/contact`, if one is to be published
- Replace the stock industry photos with the real photo shoot (real merchants,
  aprons, counters)

### Stock photo credits (Unsplash license, free commercial use)

`public/industries/`: events — unsplash.com/photos/1533174072545-7a4b6ad7a6c3,
retail — 1556740738-b6a63e27c4df, cafés — 1509042239860-f550ce710b93,
services-electrician — 1621905251189-08b45d6a269e,
mobile-courier — 1526367790999-0150786686a2,
bakery — 1509440159596-0249088772ff,
beauty-salon — 1521590832167-7bcbfaa6381f,
grocery — 1542838132-92c53300491e

`public/proof/`: shop — 1607631568010-a87245c0daf8,
vet — 1583512603805-3cc6b41f3edb, cafe — 1556740749-887f6717d7e4
