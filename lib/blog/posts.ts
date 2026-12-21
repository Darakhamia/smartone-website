/* The blog: which articles exist, which are out, and how their HTML is put on
   the page. Articles arrive as HTML from Nadya and are imported with
   scripts/blog-import.mjs into lib/blog/content; this file holds what is ours
   to decide – publication and the rendering rules. Pure data and string work,
   safe to import from server and client. */

import { SOURCES, TRANSLATIONS } from "@/lib/blog/content";
import { v as COVER_VERSION } from "@/lib/blog/covers.json";
import type { BlogSource } from "@/lib/blog/types";
import { TERMINAL_MODELS, terminalModel, type Country, type Lang } from "@/lib/countries";

export type BlogPost = BlogSource & { cover: string };

/* Articles that are imported but must not go out yet, with the reason. A held
   article is a 404, stays out of the lists, the sitemap and every link (links
   to it read as plain text) until its line here is removed. */
const HOLD: Partial<Record<string, string>> = {
  /* verifactu-obligatorio was held from 14.12 to 21.12.2026 over the
     declaración responsable: SmartOne has none, and the article promises none
     (ES-VERSIONS, 20.12.2026, rule 4). */
};

/* An article goes out at midnight in Malta on its datePublished – the date the
   article itself shows – so the whole blog can be deployed ahead of the
   launch and nothing is visible before its date. Dates before the end of
   March, so CET. */
function launchAt(date: string): Date {
  return new Date(`${date}T00:00:00+01:00`);
}

/* SO_BLOG_NOW (an ISO date) moves the clock for a local check of the launch,
   e.g. SO_BLOG_NOW=2026-12-18 next start. The host has no way to set it. */
export function blogNow(): Date {
  const fake = process.env.SO_BLOG_NOW;
  return fake ? new Date(fake) : new Date();
}

/* Newest first. Articles out on the same day open with the hub (A1, which
   every industry guide links back to) and the cost guide (A9); the rest go
   alphabetically. */
const FIRST_OF_A_DAY = ["card-machine-for-small-business", "card-machine-cost"];
const dayRank = (slug: string) => {
  const i = FIRST_OF_A_DAY.indexOf(slug);
  return i < 0 ? FIRST_OF_A_DAY.length : i;
};

/* A cover's URL carries a hash of the cover files (scripts/blog-covers.mjs
   writes lib/blog/covers.json): redrawn, it gets a new URL, so browsers and
   link previews don't keep the old picture. See images in next.config.ts. */
function coverUrl(file: string): string {
  return `/blog/img/${file}?v=${COVER_VERSION}`;
}

export const POSTS: BlogPost[] = SOURCES.map((s) => ({ ...s, cover: coverUrl(`${s.slug}-1200x630.png`) })).sort(
  (a, b) =>
    b.datePublished.localeCompare(a.datePublished) || dayRank(a.slug) - dayRank(b.slug) || a.title.localeCompare(b.title),
);

/* Translations (team chat, 17.12.2026: "translate the articles into every
   language the site has"). An article keeps one URL; a reader who chose
   another language gets its translation there, if it has one, and the
   article in its own language if not. The canonical URL, the sitemap and
   llms.txt stay with the original – that is what search engines read.

   A translation is made from one state of the article: if the article is
   re-imported with a new dateModified, its translations step aside until
   they are redone (scripts/blog-import.mjs says which). Each translation has
   its own cover, /blog/img/<slug>-<lang>-1200x630.png
   (scripts/blog-covers.mjs). */
const TRANSLATED = new Map(TRANSLATIONS.map((t) => [`${t.slug}.${t.lang}`, t]));

/** The article as a reader in `lang` gets it: its translation, or itself. */
export function localize(post: BlogPost, lang: Lang): BlogPost {
  if (post.lang === lang) return post;
  const t = TRANSLATED.get(`${post.slug}.${lang}`);
  if (!t || t.dateModified !== post.dateModified) return post;
  return { ...t, cover: coverUrl(`${post.slug}-${lang}-1200x630.png`) };
}

/* Articles about one market's own rules – Malta's law, tax office and
   procedures (ES-VERSIONS, 20.12.2026, rule 1). They are not translated, and
   they are listed only for readers in English: the site's other languages are
   the Spanish market's. Their page is open to everyone, in English. */
const ENGLISH_ONLY = new Set(["exo-number-malta", "vat-receipt-books-malta"]);

/* Spanish versions of English articles (ES-VERSIONS, rule 2): written for
   Spain by Nadya – their own slug, figures and sources – so they stand in for
   the article in Spanish and no translation of it is made. A reader in
   Spanish gets the version in the lists, in the links of other articles, and
   on the English article's address (redirected); both pages name each other
   as hreflang alternates. Only once the version is out. */
const VERSIONS: Partial<Record<string, Partial<Record<Lang, string>>>> = {
  "card-machine-contract": { es: "contrato-de-datafono" },
  "cash-float": { es: "fondo-de-caja" },
  "card-terminal-vs-cash-register": { es: "datafono-o-tpv" },
  "end-of-day-close": { es: "arqueo-de-caja" },
};

/** The article a reader in `lang` is given for `slug`: its version in that
    language when it has one out, else the article itself. */
export function versionFor(slug: string, lang: Lang, now: Date = blogNow()): string {
  const v = VERSIONS[slug]?.[lang];
  const version = v ? getPost(v) : undefined;
  return version && isLive(version, now) ? version.slug : slug;
}

/** The article's addresses by language, for hreflang: an article and its
    versions name each other, with the English one as x-default; an article
    written only in Spanish is its own x-default (ES-VERSIONS, rule 3). Empty
    for the rest – one address, whatever the reader's language. Takes the
    article as written (getPost), not a translation. */
export function articleLanguages(post: BlogPost, now: Date = blogNow()): Partial<Record<Lang | "x-default", string>> {
  const original = Object.keys(VERSIONS).find((en) => Object.values(VERSIONS[en] ?? {}).includes(post.slug));
  const en = original ?? post.slug;
  const versions = VERSIONS[en];
  if (versions) {
    const out: Partial<Record<Lang | "x-default", string>> = {};
    for (const slug of [en, ...Object.values(versions)]) {
      const p = getPost(slug);
      if (p && isLive(p, now)) out[p.lang] = `/blog/${slug}`;
    }
    if (Object.keys(out).length < 2) return {};
    out["x-default"] = out.en ?? `/blog/${post.slug}`;
    return out;
  }
  if (post.lang !== "en") return { [post.lang]: `/blog/${post.slug}`, "x-default": `/blog/${post.slug}` };
  return {};
}

/* SO_BLOG_PREVIEW=1 shows held articles too – for a local look at one before
   it is released. Like SO_BLOG_NOW, it can't be set on the host. */
const showHeld = process.env.SO_BLOG_PREVIEW === "1";

export function isLive(post: BlogPost, now: Date = blogNow()): boolean {
  return (showHeld || !HOLD[post.slug]) && now >= launchAt(post.datePublished);
}

export function livePosts(now: Date = blogNow()): BlogPost[] {
  return POSTS.filter((p) => isLive(p, now));
}

/** Whether /blog exists yet – the menu, footer and every link to it follow this. */
export function blogIsLive(now: Date = blogNow()): boolean {
  return livePosts(now).length > 0;
}

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug);
}

/** Live posts among `slugs`, in that order and in `lang` where translated
    (or as their version in `lang`) – for the link lines around the site. */
export function liveGuides(slugs: readonly string[], lang: Lang, now: Date = blogNow()): BlogPost[] {
  return slugs
    .map((slug) => getPost(versionFor(slug, lang, now)))
    .filter((p): p is BlogPost => !!p && isLive(p, now))
    .map((p) => localize(p, lang));
}

/* /blog lists the English articles for everyone, translated where the reader's
   language has a translation; an article written in another language is
   listed only for readers in that language (the Spanish ones on the Spanish
   version). In Spanish an article with a Spanish version is listed as the
   version, and the Malta-only ones are left out (ENGLISH_ONLY, VERSIONS).
   The article pages themselves are open to all. */
export function listedPosts(lang: Lang, now: Date = blogNow()): BlogPost[] {
  return livePosts(now)
    .filter((p) => lang === "en" || !ENGLISH_ONLY.has(p.slug))
    .filter((p) => versionFor(p.slug, lang, now) === p.slug)
    .map((p) => localize(p, lang))
    .filter((p) => p.lang === "en" || p.lang === lang);
}

export const PAGE_SIZE = 12;

export type BlogTopic = {
  slug: string;
  name: string;
  /** The language of name and description. */
  lang: Lang;
  description: string;
  /** The same in the other languages the topic's articles are translated into. */
  translations?: Partial<Record<Lang, { name: string; description: string }>>;
  /** The topic of its own in another language, which stands in for this one
      there once it has an article out (Nadya's Spanish topics). */
  versions?: Partial<Record<Lang, string>>;
};

export const TOPICS: BlogTopic[] = [
  {
    slug: "choosing-a-card-machine",
    name: "Choosing a card machine",
    lang: "en",
    description: "What to compare between card machines and providers before you sign.",
    versions: { es: "como-elegir-datafono" },
    translations: {
      es: { name: "Cómo elegir un datáfono", description: "Qué comparar entre datáfonos y proveedores antes de firmar." },
      uk: {
        name: "Як обрати платіжний термінал",
        description: "Що порівняти між платіжними терміналами та провайдерами, перш ніж підписати договір.",
      },
      ru: {
        name: "Как выбрать платёжный терминал",
        description: "Что сравнить между платёжными терминалами и провайдерами, прежде чем подписать договор.",
      },
    },
  },
  {
    slug: "costs-and-fees",
    name: "Costs and fees",
    lang: "en",
    description: "What a card machine really costs: the device, the fee on every payment, monthly charges and the contract.",
    translations: {
      es: {
        name: "Costes y comisiones",
        description: "Lo que cuesta de verdad un datáfono: el dispositivo, la comisión de cada pago, las cuotas mensuales y el contrato.",
      },
      uk: {
        name: "Вартість і комісії",
        description: "Скільки насправді коштує платіжний термінал: пристрій, комісія з кожного платежу, щомісячні платежі та договір.",
      },
      ru: {
        name: "Стоимость и комиссии",
        description: "Сколько на самом деле стоит платёжный терминал: устройство, комиссия с каждого платежа, ежемесячные платежи и договор.",
      },
    },
  },
  {
    slug: "industry-guides",
    name: "Industry guides",
    lang: "en",
    description: "What cafés, salons, market stalls and other small businesses need from a card machine and a till.",
    translations: {
      es: {
        name: "Guías por sector",
        description: "Qué necesitan de un datáfono y una caja las cafeterías, los salones, los puestos de mercado y otros pequeños negocios.",
      },
      uk: {
        name: "Посібники за галузями",
        description: "Що потрібно кав’ярням, салонам, ринковим яткам та іншому малому бізнесу від платіжного термінала й каси.",
      },
      ru: {
        name: "Руководства по отраслям",
        description: "Что нужно кафе, салонам, торговцам на рынках и другому малому бизнесу от платёжного терминала и кассы.",
      },
    },
  },
  {
    slug: "running-the-till",
    name: "Running the till",
    lang: "en",
    description: "Opening the till, taking card and cash through the day, and closing it so the numbers match.",
    translations: {
      uk: {
        name: "Робота з касою",
        description: "Як відкрити касу, приймати картки й готівку протягом дня і закрити її так, щоб цифри зійшлися.",
      },
      ru: {
        name: "Работа с кассой",
        description: "Как открыть кассу, принимать карты и наличные в течение дня и закрыть её так, чтобы цифры сошлись.",
      },
    },
    versions: { es: "gestion-de-caja" },
  },
  {
    slug: "malta",
    name: "Malta",
    lang: "en",
    description: "Receipt books, fiscal cash registers, EXO numbers and what the tax office expects from a business in Malta.",
  },
  {
    slug: "como-elegir-datafono",
    name: "Cómo elegir datáfono",
    lang: "es",
    description: "Qué comparar entre datáfonos, TPV y proveedores antes de firmar.",
  },
  {
    slug: "gestion-de-caja",
    name: "Gestión de caja",
    lang: "es",
    description: "Abrir la caja, cobrar con tarjeta y en efectivo durante el día y cerrarla para que cuadre.",
  },
  {
    slug: "verifactu",
    name: "VeriFactu",
    lang: "es",
    description: "Qué es VeriFactu, a quién afecta y qué preguntar a tu proveedor.",
  },
];

export function getTopic(slug: string): BlogTopic | undefined {
  return TOPICS.find((t) => t.slug === slug);
}

/** The topic's name and description in `lang`, where it has them. */
export function topicIn(topic: BlogTopic, lang: Lang): BlogTopic {
  const t = topic.translations?.[lang];
  return t ? { ...topic, ...t, lang } : topic;
}

/** Topics with at least one live article – the others have no page yet. */
export function liveTopics(now: Date = blogNow()): BlogTopic[] {
  const live = livePosts(now);
  return TOPICS.filter((t) => live.some((p) => p.topic === t.slug));
}

/** The topic a reader in `lang` is given for `slug`: its own version in that
    language when that has a page, else the topic itself. */
export function topicVersionFor(slug: string, lang: Lang, now: Date = blogNow()): string {
  const v = getTopic(slug)?.versions?.[lang];
  return v && liveTopics(now).some((t) => t.slug === v) ? v : slug;
}

/** The topics of the articles /blog lists for `lang` – its topic links. */
export function listedTopics(lang: Lang, now: Date = blogNow()): BlogTopic[] {
  const used = new Set(listedPosts(lang, now).map((p) => topicVersionFor(p.topic, lang, now)));
  // in TOPICS order, a version taking its topic's place
  const order = new Set(TOPICS.map((t) => topicVersionFor(t.slug, lang, now)));
  return [...order].filter((slug) => used.has(slug)).map((slug) => topicIn(getTopic(slug)!, lang));
}

/** A topic page's articles for a reader in `lang`: what /blog lists for them
    under it, or – for a topic of another language's articles (the Spanish
    ones read in English, Malta read in Spanish) – the topic's own articles. */
export function topicPosts(slug: string, lang: Lang, now: Date = blogNow()): BlogPost[] {
  const listed = listedPosts(lang, now).filter((p) => topicVersionFor(p.topic, lang, now) === slug);
  if (listed.length) return listed;
  return livePosts(now)
    .filter((p) => p.topic === slug)
    .map((p) => localize(p, lang));
}

/* The article HTML as it goes on the page, for one reader:
   - links to articles that are not out (held, dated later, or not written
     yet – data-planned) become plain text, as the handoff asks; a related-
     reading card pointing at one is dropped, and an emptied card row with it;
   - links to a topic page that has no live article yet become text too;
   - a link to an article or topic with a version in the reader's language
     (VERSIONS, BlogTopic.versions) goes to the version;
   - the device photo is the reader's country's model (one model per market,
     AGENTS.md). Cropped to the device by CSS: the photos are square. */
export function renderArticle(post: BlogPost, country: Country, lang: Lang, now: Date = blogNow()): string {
  const live = new Set(livePosts(now).map((p) => p.slug));
  const topics = new Set(liveTopics(now).map((t) => t.slug));

  let html = `${post.html}\n${post.stickyHtml}`.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (whole, attrs: string, inner: string) => {
    const href = attrs.match(/href="([^"]*)"/)?.[1] ?? "";
    const planned = /\sdata-planned\b/.test(attrs);
    const article = href.match(/^\/blog\/([a-z0-9-]+)$/)?.[1];
    const topic = href.match(/^\/blog\/topic\/([a-z0-9-]+)$/)?.[1];
    const isOut = article ? live.has(article) : topic ? topics.has(topic) : !planned;
    if (isOut) {
      // the reader's own-language version of the article or topic, where there is one
      const to = article ? `/blog/${versionFor(article, lang, now)}` : topic ? `/blog/topic/${topicVersionFor(topic, lang, now)}` : href;
      const a = attrs.replace(/\sdata-planned\b/, "").replace(`href="${href}"`, `href="${to}"`);
      return a === attrs ? whole : `<a${a}>${inner}</a>`;
    }
    if (inner.includes("<small>")) return "";
    return `<span class="planned">${inner}</span>`;
  });
  html = html.replace(/<div class="rel"[^>]*>\s*<\/div>/g, "");
  html = html.replace(/<section class="related">(?:(?!<div class="rel")[\s\S])*?<\/section>/g, "");

  const model = TERMINAL_MODELS[terminalModel(country)];
  const alt = {
    en: `${model.name} card terminal with built-in receipt printer`,
    es: `Terminal ${model.name} con impresora de tickets integrada`,
    uk: `Платіжний термінал ${model.name} із вбудованим принтером чеків`,
    ru: `Платёжный терминал ${model.name} со встроенным принтером чеков`,
  }[post.lang];
  return html.replace(
    "<!--device-->",
    `<img src="${model.dir}/front.webp" alt="${alt}" width="900" height="900" loading="lazy" decoding="async">`,
  );
}

/** "18 December 2026" / "18 de diciembre de 2026", as the articles write it. */
export function formatDate(date: string, lang: Lang): string {
  const locale = { en: "en-GB", es: "es-ES", uk: "uk-UA", ru: "ru-RU" }[lang];
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
