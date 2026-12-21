import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { INDUSTRIES } from "@/lib/industries";
import { articleLanguages, liveTopics, livePosts } from "@/lib/blog/posts";

/* Substantive, indexable routes. The /welcome and /login utility pages are
   left out on purpose (they're also disallowed in robots + noindex), and so is
   /case-studies: nothing on the site links to it and it has no stories on it
   yet, so listing it only offers search engines an orphaned page whose whole
   content is that we have nothing to show. Put it back the day it has a real
   case study on it. /product/tap-to-phone is out too while the product hasn't
   launched (it is noindex until then); put it back when it does. /es, a
   placeholder for Spain's Verifactu page, stays out until its full version is
   up. Every URL is absolute on SITE_URL, the canonical bare-domain https
   origin – the same as each page's canonical. */
const PAGES = [
  "",
  "/pricing",
  "/product",
  "/product/terminals",
  "/product/cash-register",
  "/merchant-portal",
  "/click",
  "/industries",
  ...INDUSTRIES.map((i) => `/industries/${i.slug}`),
  "/malta/fiscal-cash-register",
  "/malta/compare",
  "/about",
  "/contact",
  "/imprint",
  "/privacy",
  "/cookies",
];

const LEGAL = new Set(["/imprint", "/privacy", "/cookies"]);

/* Built on each request rather than once at build time, so a blog article
   dated ahead (lib/blog/posts.ts) is in the sitemap from the minute it goes
   out – and not a minute before. */
export const dynamic = "force-dynamic";

/* The blog: /blog, each topic with a live article, and each live article with
   its own dateModified as lastmod (what the article shows), so a search engine
   is told about a change only when the article says it changed. Held articles
   and those dated later are not listed. An article and its Spanish version
   name each other (hreflang), as on their pages. */
function blogEntries(): MetadataRoute.Sitemap {
  const posts = livePosts();
  if (!posts.length) return [];
  const newest = (list: typeof posts) => new Date(list.map((p) => p.dateModified).sort().at(-1)!);
  return [
    { url: `${SITE_URL}/blog`, lastModified: newest(posts), changeFrequency: "weekly", priority: 0.7 },
    ...liveTopics().map((t) => ({
      url: `${SITE_URL}/blog/topic/${t.slug}`,
      lastModified: newest(posts.filter((p) => p.topic === t.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...posts.map((p) => {
      const languages = Object.fromEntries(Object.entries(articleLanguages(p)).map(([l, path]) => [l, `${SITE_URL}${path}`]));
      return {
        url: `${SITE_URL}/blog/${p.slug}`,
        lastModified: new Date(p.dateModified),
        changeFrequency: "monthly" as const,
        priority: 0.6,
        ...(Object.keys(languages).length ? { alternates: { languages } } : {}),
      };
    }),
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    ...PAGES.map((path) => ({
      url: `${SITE_URL}${path || "/"}`,
      lastModified,
      changeFrequency: LEGAL.has(path) ? ("yearly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : LEGAL.has(path) ? 0.3 : 0.7,
    })),
    ...blogEntries(),
  ];
}
