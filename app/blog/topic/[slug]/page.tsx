import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogHeading, BlogListJsonLd, PostGrid } from "@/components/blog/post-list";
import { getTopic, livePosts, type BlogTopic } from "@/lib/blog/posts";
import { tr } from "@/lib/dictionaries";
import { getActiveLang } from "@/lib/country-server";
import { OG_BASE } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/* /blog/topic/<slug>: one topic's articles, newest first. A topic gets its
   page with its first live article; until then it is a 404, and the links to
   it in the articles read as plain text (lib/blog/posts.ts). */
function topicWithPosts(slug: string): { topic: BlogTopic; posts: ReturnType<typeof livePosts> } | null {
  const topic = getTopic(slug);
  if (!topic) return null;
  const posts = livePosts().filter((p) => p.topic === topic.slug);
  return posts.length ? { topic, posts } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = topicWithPosts((await params).slug);
  if (!found) return {};
  const { topic } = found;
  const path = `/blog/topic/${topic.slug}`;
  return {
    title: { absolute: `${topic.name} | SmartOne Blog` },
    description: topic.description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, url: path },
  };
}

export default async function BlogTopicPage({ params }: Props) {
  const found = topicWithPosts((await params).slug);
  if (!found) notFound();
  const { topic, posts } = found;
  const lang = await getActiveLang();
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
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-6">
          <PostGrid posts={posts} lang={lang} />
        </div>
      </section>
    </>
  );
}
