import { livePosts, type BlogPost } from "@/lib/blog/posts";

/* /llms.txt – the site described for language models (llmstxt.org). Its Blog
   section lists the articles that are out, so it is built on each request
   like the sitemap: an article dated ahead (lib/blog/posts.ts) joins the list
   on its day, with its own title and description. The rest is fixed text. */
export const dynamic = "force-dynamic";

const SITE = `# SmartOne

> SmartOne makes Android payment devices for European small businesses: a card payment terminal with a built-in receipt printer and the Merchant Portal, and in Malta a VAT-approved fiscal cash register in the same device. SmartOne serves Malta, Spain, Cyprus, Slovakia and the United Kingdom.

Approval: VAT-approved fiscal cash register in Malta — Government Gazette No. 21,373, Notice 46, 10 January 2025.

Key facts:
- 200,000+ SmartOne terminals deployed worldwide; SmartOne projects in 15 countries.
- One terminal model per country, as listed below.
- Transparent pricing: every fee shown up front. No settlement fees, no inactivity fees, no monthly minimums.
- Payouts go to the merchant's own existing bank account, next business day (T+1). Payments are processed by a licensed payment partner.
- The Merchant Portal shows net amounts and the commission actually paid for every settlement.
- Usually live in 4 business days from registration, including fiscal registration of the device where the market requires it.

## Countries
The site serves every country from the same URLs; the visitor picks a country, and pages without a choice show Malta.
- Malta: the SmartOne Bank Pro S (dual-screen) card terminal with the VAT-approved fiscal cash register built in — fiscal receipts and Z-reports on the same device. Live today, with our partner in Malta.
- Spain: the SmartOne Bank (5″) payment terminal, ready for Verifactu. Site in English, Spanish, Ukrainian and Russian.
- Cyprus: the SmartOne Bank Pro payment terminal — card payments and compliant receipts on one device.
- Slovakia: the SmartOne Bank Pro payment terminal.
- United Kingdom: the SmartOne Bank Pro payment terminal — card payments and the Merchant Portal; no fiscal register is required.

## Pages
- [Home](https://smartoneglobal.com/): what the device does and why merchants switch
- [Cash register](https://smartoneglobal.com/product/cash-register): the VAT-approved fiscal cash register in Malta; fiscal readiness and Verifactu in other markets
- [Fiscal cash register in Malta](https://smartoneglobal.com/malta/fiscal-cash-register): the VAT-approved fiscal cash register in Malta — no EXO number needed
- [Malta: compare](https://smartoneglobal.com/malta/compare): SmartOne's first-year cost compared with a card reader plus a separate register
- [Terminal](https://smartoneglobal.com/product/terminals): the country's payment terminal, photos and full specifications
- [Merchant Portal](https://smartoneglobal.com/merchant-portal): sales, card payments, fees and settlements across every store and terminal
- [Pricing](https://smartoneglobal.com/pricing): rates by monthly card volume (by card type in Spain), buy vs rent, FAQ
- [Contact](https://smartoneglobal.com/contact): get a terminal or ask for your exact rate
- [Product](https://smartoneglobal.com/product): the terminal, cash register (Malta), Merchant Portal and Click
- [Click](https://smartoneglobal.com/click): restaurant platform — POS, kitchen display, staff, tables and analytics
- [Industries](https://smartoneglobal.com/industries): festivals and events, retail, cafés and HoReCa, beauty and wellness, mobile vendors
- Malta industry pages — the VAT-approved fiscal cash register and card terminal in each trade: [Cafés & HoReCa](https://smartoneglobal.com/industries/cafes), [Retail](https://smartoneglobal.com/industries/retail), [Beauty & wellness](https://smartoneglobal.com/industries/beauty), [Bakeries](https://smartoneglobal.com/industries/bakery), [Grocery](https://smartoneglobal.com/industries/grocery), [Festivals & events](https://smartoneglobal.com/industries/events), [Mobile & street](https://smartoneglobal.com/industries/mobile), [Professional services](https://smartoneglobal.com/industries/services)
- [Ready for Verifactu](https://smartoneglobal.com/es): SmartOne and Spain's Verifactu
- [About](https://smartoneglobal.com/about): the company and its figures`;

const line = (p: BlogPost) => `- [${p.title}](https://smartoneglobal.com/blog/${p.slug}): ${p.description}`;

export function GET() {
  const posts = livePosts();
  const english = posts.filter((p) => p.lang === "en");
  const spanish = posts.filter((p) => p.lang === "es");
  const blog = posts.length
    ? [
        "",
        "## Blog",
        "Guides for small businesses on choosing and paying for a card machine. Every article is at [Blog](https://smartoneglobal.com/blog).",
        ...english.map(line),
        ...(spanish.length ? ["", "In Spanish, for businesses in Spain:", ...spanish.map(line)] : []),
      ]
    : [];
  return new Response([SITE, ...blog].join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
