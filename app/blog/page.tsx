import type { Metadata } from "next";
import { BlogIndex, blogIndexMetadata } from "@/components/blog/blog-index";

export function generateMetadata(): Metadata {
  return blogIndexMetadata(1);
}

export default function BlogPage() {
  return <BlogIndex page={1} />;
}
