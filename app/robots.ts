import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/* Allow everyone, including AI crawlers (explicitly, as a positive AI-SEO
   signal). Utility pages with no indexable content are disallowed – and the
   disallow is repeated in every named block, because a bot that finds its own
   block reads only that one.
   The second line of bots came with the blog (team decision, 14.12.2026):
   the search bots of ChatGPT and Claude, Bingbot (ChatGPT and Copilot search
   on Bing's index) and Common Crawl, which collects training data – allowed on
   purpose. */
const DISALLOW = ["/welcome", "/login"];
const AI_BOTS = [
  "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended",
  "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Bingbot", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      ...AI_BOTS.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
