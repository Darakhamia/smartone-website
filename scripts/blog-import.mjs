#!/usr/bin/env node
/* Imports blog articles delivered as standalone HTML (Nadya's
   Landing/blog/for-david/<slug>.html) into lib/blog/content/<slug>.json, which
   the /blog routes render.

     node scripts/blog-import.mjs <folder with the .html files>

   Re-run it whenever a new or corrected file arrives: it overwrites the JSON
   for every file in the folder and rewrites lib/blog/content/index.ts
   (scripts/blog-index.mjs). Translations (<slug>.<lang>.json) are not touched
   – see the note it prints at the end. Nothing
   else is generated, so publication (date, hold) stays in lib/blog/posts.ts.

   What it changes on the way in – the text itself is never touched:
   - drops the mock page around the article (its nav, footer, fonts, CSS and
     scripts): the site's own header, footer, styles and behaviour replace them;
   - drops the Organization node from the JSON-LD – the site renders its own on
     every page (components/seo/jsonld.tsx), with the confirmed profiles;
   - makes links to smartoneglobal.com relative, and strips ?country=…&lang=…
     from links to the industry pages: a reader from Spain or the UK following
     an article link would otherwise be switched to Malta. The country links on
     the pricing grid keep theirs – there the reader picks the country;
   - turns every "#talk" button into a call-back form trigger (data-talk) with
     the GTM attributes the site's other "Talk to us" buttons carry;
   - marks links to articles that are not out yet as data-planned (A9 used
     href="#top" for them); the page decides at render time which are live;
   - replaces the device photo with a marker: the page puts in the model of the
     reader's country (Malta Bank Pro S, Spain Bank, elsewhere Bank Pro). */

import fs from "node:fs";
import path from "node:path";
import { writeIndex } from "./blog-index.mjs";

const SITE = "https://smartoneglobal.com";
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../lib/blog/content");

const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/blog-import.mjs <folder with article .html files>");
  process.exit(1);
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
const text = (html) => decode(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

function must(value, what, file) {
  if (value === undefined || value === null || value === "") throw new Error(`${file}: no ${what}`);
  return value;
}

function meta(html, key, file) {
  const re = new RegExp(`<meta (?:name|property)="${key.replace(/[:.]/g, "\\$&")}" content="([^"]*)"`);
  return decode(must(html.match(re)?.[1], key, file));
}

const files = fs
  .readdirSync(src)
  .filter((f) => f.endsWith(".html") && !f.startsWith("._"))
  .sort();
if (!files.length) throw new Error(`no .html files in ${src}`);

/* Titles of all incoming articles, to resolve A9's "#top" cards by name. */
const titles = new Map();
for (const f of files) {
  const html = fs.readFileSync(path.join(src, f), "utf8");
  const h1 = html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1];
  if (h1) titles.set(f.replace(/\.html$/, ""), text(h1).toLowerCase());
}
const slugByTitle = (t) => {
  const want = t.toLowerCase().replace(/[:?].*$/, "").trim();
  for (const [slug, title] of titles) if (title.startsWith(want) || want.startsWith(title)) return slug;
  return null;
};

/* Which button a "#talk" link is, from the nearest block that opened before it. */
const TALK_SPOTS = [
  ['class="icta"', "blog-mid"],
  ['class="cta"', "blog-end"],
  ['class="rcta"', "blog-rail"],
  ['class="mcta"', "blog-sticky"],
];
function talkButtons(html, slug) {
  return html.replace(/href="#talk"/g, (m, offset) => {
    let spot = "blog";
    let at = -1;
    for (const [marker, name] of TALK_SPOTS) {
      const i = html.lastIndexOf(marker, offset);
      if (i > at) [at, spot] = [i, name];
    }
    return `href="/contact" data-talk data-track="cta-talk-to-us" data-location="${spot}" data-page="${slug}"`;
  });
}

function body(html, slug) {
  let out = html
    .replaceAll(`href="${SITE}/"`, 'href="/"')
    .replaceAll(`href="${SITE}/`, 'href="/')
    .replace(/(href="\/industries[^"?]*)\?country=[a-z]{2}&amp;lang=[a-z]{2}"/g, '$1"')
    .replace(/<img src="\/blog\/img\/smartone-bank-pro\.png"[^>]*>/g, "<!--device-->")
    .replace(/<a href="#top">([\s\S]*?)<\/a>/g, (_, inner) => {
      const label = text(inner.replace(/<small>[\s\S]*?<\/small>/, ""));
      const target = slugByTitle(label);
      return `<a href="${target ? `/blog/${target}` : "#"}" data-planned>${inner}</a>`;
    });
  out = talkButtons(out, slug);
  if (/<script|\son[a-z]+=/i.test(out)) throw new Error(`${slug}: script or inline handler left in the body`);
  return out.trim();
}

fs.mkdirSync(OUT, { recursive: true });
const slugs = [];

for (const f of files) {
  const slug = f.replace(/\.html$/, "");
  const html = fs.readFileSync(path.join(src, f), "utf8");

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== `${SITE}/blog/${slug}`) throw new Error(`${f}: canonical ${canonical} does not match the file name`);

  const ld = JSON.parse(must(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1], "JSON-LD", f));
  const graph = ld["@graph"].filter((n) => n["@type"] !== "Organization");
  const posting = must(
    graph.find((n) => n["@type"] === "BlogPosting"),
    "BlogPosting",
    f,
  );

  const main = must(html.match(/<main id="top">([\s\S]*?)<\/main>/)?.[1], "<main>", f);
  const mcta = html.match(/<div class="mcta">[\s\S]*?<\/div>/)?.[0] ?? "";
  const topic = must(main.match(/href="https:\/\/smartoneglobal\.com\/blog\/topic\/([a-z0-9-]+)"/)?.[1], "topic link", f);

  const post = {
    slug,
    lang: must(html.match(/<html lang="([a-z]{2})"/)?.[1], "lang", f),
    title: text(must(main.match(/<h1>([\s\S]*?)<\/h1>/)?.[1], "h1", f)),
    seoTitle: decode(must(html.match(/<title>([^<]*)<\/title>/)?.[1], "title", f)),
    description: meta(html, "description", f),
    ogTitle: meta(html, "og:title", f),
    ogDescription: meta(html, "og:description", f),
    dek: text(must(main.match(/<p class="dek">([\s\S]*?)<\/p>/)?.[1], "dek", f)),
    topic,
    topicName: must(posting.articleSection, "articleSection", f),
    datePublished: meta(html, "article:published_time", f),
    dateModified: meta(html, "article:modified_time", f),
    readMinutes: Number(must(main.match(/(\d+) min/)?.[1], "reading time", f)),
    jsonLd: graph,
    html: body(main, slug),
    stickyHtml: mcta ? talkButtons(mcta, slug) : "",
  };
  if (posting.datePublished !== post.datePublished || posting.dateModified !== post.dateModified)
    throw new Error(`${f}: JSON-LD dates differ from the Open Graph ones`);

  fs.writeFileSync(path.join(OUT, `${slug}.json`), JSON.stringify(post, null, 2) + "\n");
  slugs.push(slug);
  console.log(`${slug}: ${post.lang}, ${post.topic}, ${post.datePublished}, ${post.html.length} chars`);
}

/* The index lists every JSON in the folder, not only this run's files, so
   importing one corrected article doesn't drop the others. */
const { sources, translations } = writeIndex();
console.log(`index: ${sources} articles, ${translations} translations`);

/* A translation is made from the article as it was: after a correction it
   is out of date. It stays off the site until it is redone (posts.ts shows a
   translation only while its dateModified matches the article's) – but a fix
   that keeps the date needs the translation redone by hand. */
const stale = fs.readdirSync(OUT).filter((f) => slugs.some((s) => f.startsWith(`${s}.`) && /\.[a-z]{2}\.json$/.test(f)));
if (stale.length) console.warn(`\n! translations of the articles just imported – check them against the new text:\n  ${stale.join("\n  ")}`);
