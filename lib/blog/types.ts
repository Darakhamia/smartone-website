import type { Lang } from "@/lib/countries";

/* One article as scripts/blog-import.mjs writes it to lib/blog/content, or a
   translation of one (<slug>.<lang>.json: the same shape, the same slug). */
export type BlogSource = {
  slug: string;
  /** The language of this text: the article's own, or the translation's. */
  lang: Lang;
  /** The h1. */
  title: string;
  /** The <title>, already ending in "| SmartOne". */
  seoTitle: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  /** The standfirst under the h1, reused on the article cards. */
  dek: string;
  topic: string;
  topicName: string;
  /** YYYY-MM-DD, as shown under the title and in the markup. */
  datePublished: string;
  dateModified: string;
  readMinutes: number;
  /** schema.org @graph without the Organization node (the site renders its own). */
  jsonLd: Record<string, unknown>[];
  /** Everything inside the article's <main>: breadcrumbs to related reading. */
  html: string;
  /** The mobile "Talk to us" bar, or "". */
  stickyHtml: string;
};
