import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogHeading, BlogListJsonLd, Pagination, PostGrid } from "@/components/blog/post-list";
import { blogIsLive, listedPosts, PAGE_SIZE } from "@/lib/blog/posts";
import { tr } from "@/lib/dictionaries";
import { getActiveLang } from "@/lib/country-server";
import { OG_BASE } from "@/lib/seo";

/* /blog and /blog/page/<n>: every listed article, newest first, PAGE_SIZE a
   page, with plain links between pages (no loading by script). */

export const BLOG_TITLE = "Blog: card machines, fees and industry guides";
const BLOG_DESCRIPTION =
  "Guides for small businesses: how to choose a card machine, what it really costs in fees and contracts, and what cafés, salons and stalls need.";

export function blogIndexMetadata(page: number): Metadata {
  if (!blogIsLive()) return {};
  const path = page === 1 ? "/blog" : `/blog/page/${page}`;
  return {
    title: page === 1 ? BLOG_TITLE : `${BLOG_TITLE} – page ${page}`,
    description: BLOG_DESCRIPTION,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, url: path },
  };
}

export async function BlogIndex({ page }: { page: number }) {
  if (!blogIsLive()) notFound();
  const lang = await getActiveLang();
  const posts = listedPosts(lang);
  const pages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  if (page > pages) notFound();
  const shown = posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const english = lang !== "en" && shown.some((p) => p.lang === "en");

  return (
    <>
      <BlogListJsonLd
        posts={shown}
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ]}
      />
      <BlogHeading
        lang={lang}
        eyebrow={tr(lang, "SmartOne Blog", "Blog de SmartOne", "Блог SmartOne", "Блог SmartOne")}
        title={tr(
          lang,
          "Card machines, fees and running a small business",
          "Datáfonos, comisiones y cómo llevar un pequeño negocio",
          "Платіжні термінали, комісії та малий бізнес",
          "Платёжные терминалы, комиссии и малый бизнес",
        )}
        intro={
          tr(
            lang,
            "Plain guides to choosing a card machine, what it really costs and what your kind of business needs from it.",
            "Guías claras para elegir un datáfono, saber cuánto cuesta de verdad y qué necesita tu tipo de negocio.",
            "Зрозумілі посібники: як обрати платіжний термінал, скільки він насправді коштує і що потрібно саме вашому бізнесу.",
            "Понятные руководства: как выбрать платёжный терминал, сколько он на самом деле стоит и что нужно именно вашему бизнесу.",
          ) +
          (english
            ? " " + tr(lang, "", "Los artículos están en inglés.", "Статті англійською мовою.", "Статьи на английском языке.")
            : "")
        }
        current={null}
      />
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-6">
          <PostGrid posts={shown} lang={lang} />
          <Pagination lang={lang} page={page} pages={pages} />
        </div>
      </section>
    </>
  );
}
