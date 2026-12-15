import Image from "next/image";
import Link from "next/link";
import { formatDate, liveTopics, type BlogPost } from "@/lib/blog/posts";
import { tr } from "@/lib/dictionaries";
import type { Lang } from "@/lib/countries";
import { SITE_URL } from "@/lib/site";

/* The pieces of /blog, /blog/page/<n> and /blog/topic/<slug>: the heading with
   the topic links, the grid of article cards and the plain-link pagination.
   The site's own words follow the reader's language; article titles stay in
   the article's language. */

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
  const topics = liveTopics();
  return (
    <section className="pt-10 pb-10 lg:pt-14">
      <div className="mx-auto max-w-6xl px-6">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-8 text-[13.5px] text-ink-2">
            <ol className="flex flex-wrap gap-1.5">
              {crumbs.map((c, i) => (
                <li key={c.name} className="flex gap-1.5">
                  {i > 0 && <span className="text-ink-3">›</span>}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-ink">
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
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="h-display mt-4 max-w-200 text-[clamp(34px,4.6vw,56px)] leading-[1.05]">{title}</h1>
        <p className="lead mt-5 max-w-150 text-[17px] leading-relaxed text-ink-2 sm:text-lg">{intro}</p>
        {topics.length > 1 && (
          <nav aria-label={tr(lang, "Topics", "Temas", "Теми", "Темы")} className="mt-8">
            <ul className="flex flex-wrap gap-2">
              <li>
                <TopicChip href="/blog" active={current === null}>
                  {tr(lang, "All articles", "Todos los artículos", "Усі статті", "Все статьи")}
                </TopicChip>
              </li>
              {topics.map((t) => (
                <li key={t.slug} lang={t.lang}>
                  <TopicChip href={`/blog/topic/${t.slug}`} active={current === t.slug}>
                    {t.name}
                  </TopicChip>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}

function TopicChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-block rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${
        active ? "bg-ink text-white" : "bg-bg-2 text-ink-2 hover:bg-brand-tint hover:text-brand"
      }`}
    >
      {children}
    </Link>
  );
}

export function PostGrid({ posts, lang }: { posts: BlogPost[]; lang: Lang }) {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p, i) => (
        <li key={p.slug} lang={p.lang}>
          <article className="group">
            <Link href={`/blog/${p.slug}`} className="block">
              <Image
                src={p.cover}
                alt=""
                width={1200}
                height={630}
                sizes="(min-width: 1024px) 368px, (min-width: 640px) 50vw, 100vw"
                priority={i < 3}
                className="aspect-[1200/630] w-full rounded-2xl bg-bg-2 object-cover transition-opacity group-hover:opacity-90"
              />
              <span className="eyebrow mt-5 block">{p.topicName}</span>
              <h2 className="mt-2 font-display text-[21px] leading-snug font-semibold tracking-tight group-hover:text-brand">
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
        </li>
      ))}
    </ul>
  );
}

export function Pagination({ lang, page, pages }: { lang: Lang; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? "/blog" : `/blog/page/${n}`);
  return (
    <nav aria-label={tr(lang, "Pages", "Páginas", "Сторінки", "Страницы")} className="mt-16 flex items-center justify-between gap-4 text-[15px] font-semibold">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className="text-brand hover:text-brand-d">
          ← {tr(lang, "Newer articles", "Artículos más recientes", "Новіші статті", "Более новые статьи")}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-ink-3">
        {page} / {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} rel="next" className="text-brand hover:text-brand-d">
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
