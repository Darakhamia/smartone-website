import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BlogHeading, BlogListJsonLd, PostSection } from "@/components/blog/post-list";
import { getTopic, topicIn, topicPosts, topicVersionFor, type BlogPost, type BlogTopic } from "@/lib/blog/posts";
import type { Lang } from "@/lib/countries";
import { tr } from "@/lib/dictionaries";
import { getActiveLang } from "@/lib/country-server";
import { OG_BASE } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/* /blog/topic/<slug>: one topic's articles, newest first. A topic gets its
   page with its first live article; until then it is a 404, and the links to
   it in the articles read as plain text (lib/blog/posts.ts). Its name and
   articles are in the reader's language where translated; a reader whose
   language has a topic of its own for it (Nadya's Spanish topics) is sent
   there. */
function topicWithPosts(slug: string, lang: Lang): { topic: BlogTopic; posts: BlogPost[] } | null {
  const topic = getTopic(slug);
  if (!topic) return null;
  const posts = topicPosts(topic.slug, lang);
  return posts.length ? { topic: topicIn(topic, lang), posts } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await getActiveLang();
  const found = topicWithPosts((await params).slug, lang);
  if (!found) return {};
  const { topic } = found;
  const path = `/blog/topic/${topic.slug}`;
  return {
    title: { absolute: `${topic.name} | ${tr(lang, "SmartOne Blog", "Blog de SmartOne", "Блог SmartOne", "Блог SmartOne")}` },
    description: topic.description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, url: path },
  };
}

export default async function BlogTopicPage({ params }: Props) {
  const { slug } = await params;
  const lang = await getActiveLang();
  const found = topicWithPosts(slug, lang);
  if (!found) notFound();
  const version = topicVersionFor(slug, lang);
  if (version !== slug) redirect(`/blog/topic/${version}`);
  const { topic, posts } = found;
  const path = `/blog/topic/${topic.slug}`;

  return (
    <>
      <BlogListJsonLd
        posts={posts}
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: topic.name, path },
        ]}
      />
      <BlogHeading
        lang={lang}
        eyebrow={tr(lang, "SmartOne Blog", "Blog de SmartOne", "Блог SmartOne", "Блог SmartOne")}
        title={topic.name}
        intro={topic.description}
        current={topic.slug}
        crumbs={[
          { name: tr(lang, "Home", "Inicio", "Головна", "Главная"), href: "/" },
          { name: tr(lang, "Blog", "Blog", "Блог", "Блог"), href: "/blog" },
          { name: topic.name },
        ]}
      />
      <PostSection posts={posts} lang={lang} />
    </>
  );
}
