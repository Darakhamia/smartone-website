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
  /* Review of 14.12.2026: does SmartOne have a declaración responsable for the
     device software? Alex is asking Mark. If yes, keep "Está preparado para
     VeriFactu" and bring back "pídenos la declaración responsable"; if no,
     delete the sentence "Está preparado para VeriFactu." Before it goes out,
     also settle the 2027 dates in its table with Alex – the rest of the
     Spanish site dropped "Verifactu 2027" (01.12.2026). */
  "verifactu-obligatorio": "waiting for Mark: declaración responsable",
};

/* An article goes out at midnight in Malta on its datePublished – the date the
   article itself shows – so the whole blog can be deployed ahead of the
   launch and nothing is visible before its date. December dates, so CET. */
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

/** Live posts among `slugs`, in that order and in `lang` where translated –
    for the link lines around the site. */
export function liveGuides(slugs: readonly string[], lang: Lang, now: Date = blogNow()): BlogPost[] {
  return slugs
    .map(getPost)
    .filter((p): p is BlogPost => !!p && isLive(p, now))
    .map((p) => localize(p, lang));
}

/* /blog lists the English articles for everyone, translated where the reader's
   language has a translation; an article written in another language is
   listed only for readers in that language (the Spanish ones on the Spanish
   version). The article pages themselves are open to all. */
export function listedPosts(lang: Lang, now: Date = blogNow()): BlogPost[] {
  return livePosts(now)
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
};

export const TOPICS: BlogTopic[] = [
  {
    slug: "choosing-a-card-machine",
    name: "Choosing a card machine",
    lang: "en",
    description: "What to compare between card machines and providers before you sign.",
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

/* The article HTML as it goes on the page, for one reader:
   - links to articles that are not out (held, dated later, or not written
     yet – data-planned) become plain text, as the handoff asks; a related-
     reading card pointing at one is dropped, and an emptied card row with it;
   - links to a topic page that has no live article yet become text too;
   - the device photo is the reader's country's model (one model per market,
     AGENTS.md). Cropped to the device by CSS: the photos are square. */
export function renderArticle(post: BlogPost, country: Country, now: Date = blogNow()): string {
  const live = new Set(livePosts(now).map((p) => p.slug));
  const topics = new Set(liveTopics(now).map((t) => t.slug));

  let html = `${post.html}\n${post.stickyHtml}`.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, (whole, attrs: string, inner: string) => {
    const href = attrs.match(/href="([^"]*)"/)?.[1] ?? "";
    const planned = /\sdata-planned\b/.test(attrs);
    const article = href.match(/^\/blog\/([a-z0-9-]+)$/)?.[1];
    const topic = href.match(/^\/blog\/topic\/([a-z0-9-]+)$/)?.[1];
    const isOut = article ? live.has(article) : topic ? topics.has(topic) : !planned;
    if (isOut) return planned ? `<a${attrs.replace(/\sdata-planned\b/, "")}>${inner}</a>` : whole;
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
