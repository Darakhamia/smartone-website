import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ViewTransition } from "react";
import "../article.css";
import { ArticleEnhancer } from "@/components/blog/article-enhancer";
import { articleLanguages, getPost, isLive, localize, renderArticle, versionFor } from "@/lib/blog/posts";
import { getActiveCountry, getActiveLang } from "@/lib/country-server";

type Props = { params: Promise<{ slug: string }> };

/* One article. Its words, headings, breadcrumbs, FAQ, sources and related
   reading are Nadya's HTML as delivered (see lib/blog/posts.ts for the few
   things decided on the page); this file adds the site around it and the
   head: title, description, canonical, Open Graph and the JSON-LD graph. An
   article that isn't out yet – held, or before its date – is a 404.
   A reader in another language gets the translation, where there is one, at
   the same URL (localize in lib/blog/posts.ts); the canonical stays this URL.
   An article with a version of its own in the reader's language (Nadya's
   Spanish ones) sends them there instead – only readers who chose that
   language, so search engines, which carry no cookie, see both. */
const OG_LOCALE = { en: "en_GB", es: "es_ES", uk: "uk_UA", ru: "ru_RU" } as const;

async function findPost(slug: string) {
  const post = getPost(slug);
  return post && isLive(post) ? localize(post, await getActiveLang()) : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findPost((await params).slug);
  if (!post) return {};
  const path = `/blog/${post.slug}`;
  const image = { url: post.cover, width: 1200, height: 630, alt: post.title };
  return {
    title: { absolute: post.seoTitle },
    description: post.description,
    alternates: { canonical: path, languages: articleLanguages(getPost(post.slug) ?? post) },
    openGraph: {
      type: "article",
      siteName: "SmartOne",
      url: path,
      title: post.ogTitle,
      description: post.ogDescription,
      images: [image],
      publishedTime: post.datePublished,
      modifiedTime: post.dateModified,
      section: post.topicName,
      locale: OG_LOCALE[post.lang],
    },
    twitter: { card: "summary_large_image", title: post.ogTitle, description: post.ogDescription, images: [image] },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const lang = await getActiveLang();
  const post = await findPost(slug);
  if (!post) notFound();
  const version = versionFor(slug, lang);
  if (version !== slug) redirect(`/blog/${version}`);
  const html = renderArticle(post, await getActiveCountry(), lang);
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": post.jsonLd }).replace(/</g, "\\u003c");

  /* Opened from a blog link (transition type "blog"), the page before it
     fades out and the article rises in (globals.css, "Blog: animated
     navigation"); opened from outside, its header and then its text rise in
     (article.css). The enhancer stays outside the transition: its reading
     bar is fixed to the window. */
  return (
    <>
      <ViewTransition enter={{ blog: "blog-in", default: "none" }} exit={{ blog: "blog-out", default: "none" }} default="none">
        <div className="so-article" lang={post.lang}>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
          <div dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </ViewTransition>
      <ArticleEnhancer lang={post.lang} />
    </>
  );
}
