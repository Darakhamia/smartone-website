import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { BlogIndex, blogIndexMetadata } from "@/components/blog/blog-index";

type Props = { params: Promise<{ n: string }> };

/* /blog/page/2 and on. Page 1 is /blog itself; anything that isn't a plain
   page number is a 404. */
function pageNumber(n: string): number | null {
  return /^[1-9]\d{0,3}$/.test(n) ? Number(n) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = pageNumber((await params).n);
  return page && page > 1 ? blogIndexMetadata(page) : {};
}

export default async function BlogListPage({ params }: Props) {
  const page = pageNumber((await params).n);
  if (page === null) notFound();
  if (page === 1) permanentRedirect("/blog");
  return <BlogIndex page={page} />;
}
