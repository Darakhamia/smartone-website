import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { PendingVeil } from "@/components/blog/link-pending";
import { TopicChips } from "@/components/blog/topic-chips";
import { formatDate, liveTopics, topicIn, type BlogPost } from "@/lib/blog/posts";
import { tr } from "@/lib/dictionaries";
import type { Lang } from "@/lib/countries";
import { SITE_URL } from "@/lib/site";

/* The pieces of /blog, /blog/page/<n> and /blog/topic/<slug>: the heading with
   the topic links, the grid of article cards and the plain-link pagination.
   The site's own words follow the reader's language; so do the article
   titles where the article is translated (localize in lib/blog/posts.ts).

   Motion (team chat, 17.12.2026: the blog felt "wooden"):
   – opened from outside, the heading and then the cards rise in one after
     another (.blog-rise in globals.css, on a fresh page load only);
   – a navigation from a blog link (transition type "blog") is a view
     transition: the heading and the grid fade out and the next ones rise in,
     a card that is on both pages glides to its new place, and the topic pill
     slides along (topic-chips.tsx).
   React animates a <ViewTransition> coming or going only when no new DOM
   element wraps it, so the heading and the grid are each wrapped at the top
   of the page, and the topic links between them stay still. */

/* <ViewTransition> classes: only navigations from blog links animate. */
const IN = { blog: "blog-in", default: "none" };
const OUT = { blog: "blog-out", default: "none" };

export function BlogHeading({
  lang,
  eyebrow,
  title,
  intro,
  current,
  crumbs,
}: {
  lang: Lang;
  eyebrow: string;
  title: string;
  intro: string;
  /** The topic being shown, or null for the whole blog. */
  current: string | null;
  crumbs?: { name: string; href?: string }[];
}) {
  const topics = liveTopics().map((t) => topicIn(t, lang));
  return (
    <>
      <ViewTransition enter={IN} exit={OUT} default="none">
        <section className="pt-10 lg:pt-14">
          <div className="mx-auto max-w-6xl px-6">
            {crumbs && (
              <nav aria-label="Breadcrumb" className="blog-rise mb-8 text-[13.5px] text-ink-2">
                <ol className="flex flex-wrap gap-1.5">
                  {crumbs.map((c, i) => (
                    <li key={c.name} className="flex gap-1.5">
                      {i > 0 && <span className="text-ink-3">›</span>}
                      {c.href ? (
                        <Link href={c.href} transitionTypes={["blog"]} className="hover:text-ink">
                          {c.name}
                        </Link>
                      ) : (
                        <span aria-current="page">{c.name}</span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <span className="eyebrow blog-rise block">{eyebrow}</span>
            <h1 className="h-display blog-rise blog-d1 mt-4 max-w-200 text-[clamp(34px,4.6vw,56px)] leading-[1.05]">{title}</h1>
            <p className="lead blog-rise blog-d2 mt-5 max-w-150 text-[17px] leading-relaxed text-ink-2 sm:text-lg">{intro}</p>
          </div>
        </section>
      </ViewTransition>
      <section className="pb-10">
        <div className="mx-auto max-w-6xl px-6">
          {topics.length > 1 && (
            <div className="blog-rise blog-d3">
              <TopicChips
                label={tr(lang, "Topics", "Temas", "Теми", "Темы")}
                active={current}
                chips={[
                  { key: null, href: "/blog", name: tr(lang, "All articles", "Todos los artículos", "Усі статті", "Все статьи") },
                  ...topics.map((t) => ({ key: t.slug, href: `/blog/topic/${t.slug}`, name: t.name, lang: t.lang })),
                ]}
              />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** The grid of cards and, on /blog, the pagination – one block for the view
    transition, a moment after the heading. */
export function PostSection({ posts, lang, page }: { posts: BlogPost[]; lang: Lang; page?: { page: number; pages: number } }) {
  return (
    <ViewTransition enter={{ blog: "blog-in blog-d2", default: "none" }} exit={OUT} default="none">
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-6">
          <PostGrid posts={posts} lang={lang} />
          {page && <Pagination lang={lang} page={page.page} pages={page.pages} />}
        </div>
      </section>
    </ViewTransition>
  );
}

export function PostGrid({ posts, lang }: { posts: BlogPost[]; lang: Lang }) {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p, i) => (
        <li key={p.slug} lang={p.lang}>
          {/* Named after the article: a card on both the old and the new list
              glides to its new place; the rest come and go with the grid. */}
          <ViewTransition name={`blog-card-${p.slug}`} share={{ blog: "blog-move", default: "none" }} default="none">
            <article
              className="group blog-rise"
              style={{ "--rise-delay": `${0.3 + Math.min(i, 8) * 0.07}s` } as React.CSSProperties}
            >
              <Link href={`/blog/${p.slug}`} transitionTypes={["blog"]} className="block">
                <span className="relative block overflow-hidden rounded-2xl bg-bg-2">
                  <Image
                    src={p.cover}
                    alt=""
                    width={1200}
                    height={630}
                    sizes="(min-width: 1024px) 368px, (min-width: 640px) 50vw, 100vw"
                    priority={i < 3}
                    className="aspect-[1200/630] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                  <PendingVeil />
                </span>
                <span className="eyebrow mt-5 block">{p.topicName}</span>
                <h2 className="mt-2 font-display text-[21px] leading-snug font-semibold tracking-tight transition-colors duration-300 group-hover:text-brand">
                  {p.title}
                </h2>
              </Link>
              <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-ink-2">{p.dek}</p>
              <p className="mt-3 text-[13.5px] text-ink-3">
                <time dateTime={p.datePublished}>{formatDate(p.datePublished, lang)}</time>
                {" · "}
                {p.readMinutes} {tr(lang, "min read", "min de lectura", "хв читання", "мин чтения")}
              </p>
            </article>
          </ViewTransition>
        </li>
      ))}
    </ul>
  );
}

export function Pagination({ lang, page, pages }: { lang: Lang; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? "/blog" : `/blog/page/${n}`);
  const link = "text-brand hover:text-brand-d";
  return (
    <nav aria-label={tr(lang, "Pages", "Páginas", "Сторінки", "Страницы")} className="mt-16 flex items-center justify-between gap-4 text-[15px] font-semibold">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" prefetch transitionTypes={["blog"]} className={link}>
          ← {tr(lang, "Newer articles", "Artículos más recientes", "Новіші статті", "Более новые статьи")}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-ink-3">
        {page} / {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} rel="next" prefetch transitionTypes={["blog"]} className={link}>
          {tr(lang, "Older articles", "Artículos anteriores", "Старіші статті", "Более старые статьи")} →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** schema.org Blog (with its posts) and the breadcrumb trail, for the list pages. */
export function BlogListJsonLd({ posts, crumbs }: { posts: BlogPost[]; crumbs: { name: string; path: string }[] }) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${SITE_URL}/blog#blog`,
        name: "SmartOne Blog",
        url: `${SITE_URL}/blog`,
        publisher: { "@id": `${SITE_URL}/#organization` },
        blogPost: posts.map((p) => ({
          "@type": "BlogPosting",
          "@id": `${SITE_URL}/blog/${p.slug}#article`,
          headline: p.title,
          url: `${SITE_URL}/blog/${p.slug}`,
          datePublished: p.datePublished,
          dateModified: p.dateModified,
          inLanguage: p.lang,
          image: `${SITE_URL}${p.cover}`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: `${SITE_URL}${c.path}`,
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
