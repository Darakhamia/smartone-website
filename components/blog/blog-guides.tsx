import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { liveGuides } from "@/lib/blog/posts";
import { tr } from "@/lib/dictionaries";
import { getActiveLang } from "@/lib/country-server";

/* Links from a site page to the blog articles that answer its reader's next
   question – the handoff's rules (15.12.2026):
   - only articles that are out: before its date, or while held, an article
     simply isn't in the row, and with none out the block isn't there at all;
   - plain links in the server HTML, no nofollow;
   - the link text is the question itself – the article's title, never "Read
     more";
   - no more than three from one page.
   Titles are in the reader's language where the article is translated, and
   in the article's own otherwise. */
export async function BlogGuides({ slugs, className = "pb-20" }: { slugs: readonly string[]; className?: string }) {
  const lang = await getActiveLang();
  const posts = liveGuides(slugs, lang).slice(0, 3);
  if (!posts.length) return null;

  return (
    <section aria-labelledby="blog-guides" className={className}>
      <div className="mx-auto max-w-6xl px-6">
        <h2 id="blog-guides" className="font-display text-[20px] font-semibold tracking-tight">
          {tr(lang, "From our blog", "De nuestro blog", "З нашого блогу", "Из нашего блога")}
        </h2>
        <ul className={`mt-5 grid gap-4 ${posts.length > 1 ? "md:grid-cols-2" : ""} ${posts.length > 2 ? "lg:grid-cols-3" : ""}`}>
          {posts.map((p) => (
            <li key={p.slug} lang={p.lang}>
              <Link
                href={`/blog/${p.slug}`}
                transitionTypes={["blog"]}
                className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-line bg-white p-5 transition-[border-color,translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_14px_30px_-18px_rgba(90,25,181,0.45)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span>
                  <span className="eyebrow block">{p.topicName}</span>
                  <span className="mt-2 block text-[16.5px] leading-snug font-semibold text-ink group-hover:text-brand">{p.title}</span>
                </span>
                <ArrowRight className="mt-6 size-4.5 shrink-0 text-brand transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* Which articles each page links to. Slugs of articles that aren't written
   yet are fine here – they appear on the day they go out. */
export const GUIDES = {
  home: ["card-machine-for-small-business", "card-machine-cost", "card-machine-for-cafes"],
  industries: ["card-machine-for-small-business"],
  pricing: ["card-machine-cost"],
  maltaCompare: ["card-machine-cost"],
  merchantPortal: ["card-machine-for-small-business"],
  industry: {
    cafes: ["card-machine-for-cafes", "opening-a-cafe-checklist"],
    beauty: ["card-machine-for-hairdressers", "salon-cancellation-policy"],
    events: ["card-machine-for-market-stalls"],
    mobile: ["card-machine-for-market-stalls", "card-machine-for-hairdressers"],
  } as Partial<Record<string, readonly string[]>>,
} as const;
