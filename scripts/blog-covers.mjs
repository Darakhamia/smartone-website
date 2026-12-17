// Renders the blog covers – public/blog/img/<slug>-1200x630.png – from the
// list below: the article's topic and a short headline on the brand panel,
// and next to it a photo from the site or a plain tinted field, with one card
// that shows something from the article itself.
//
//   node scripts/blog-covers.mjs            all covers
//   node scripts/blog-covers.mjs <slug>…    only these
//
// Needs Playwright with Chromium (preinstalled in the dev container; it is
// not a dependency of the site).
//
// Rules for what goes on a cover (the covers are shown in every country):
// – no terminal: each country is shown only its own model (AGENTS.md), and a
//   cover can't know who is looking – so no device photos or renders;
// – no currency except where the article itself uses one (the UK pays in £);
// – nothing the article doesn't say; numbers are the article's own examples.

import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = (p) => join(ROOT, "public", p);
const dataUri = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const photo = (p) => dataUri(pub(p), p.endsWith(".png") ? "image/png" : "image/jpeg");

const FONT = dataUri(join(ROOT, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), "font/woff2");
const FONT_EXT = dataUri(join(ROOT, "node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2"), "font/woff2");
const LOGO = readFileSync(pub("logo.svg"), "utf8").replace(/#5A19B5/gi, "#ffffff");
const MARK = readFileSync(pub("logo-mark.svg"), "utf8").replace(/#5A19B5/gi, "currentColor");

const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;

/* ── the cards ──────────────────────────────────────────────────────────── */

const rows = (items) =>
  items
    .map(
      ([label, value, cls = ""]) =>
        `<div class="row ${cls}"><span>${label}</span>${value ? `<b>${value}</b>` : ""}</div>`,
    )
    .join("");

const checklist = (title, items) => `
  <div class="card">
    <div class="tag">${title}</div>
    <ul class="checks">${items
      .map(([text, done]) => `<li class="${done ? "done" : ""}"><i>${done ? check : ""}</i>${text}</li>`)
      .join("")}</ul>
  </div>`;

const COVERS = {
  "card-machine-for-small-business": {
    topic: "Choosing a card machine",
    title: "Card machine for small business",
    sub: "What to compare before you choose",
    photo: "industries/retail.jpg",
    position: "center 40%",
    card: `
      <div class="card">
        <div class="tag">5 questions for every provider</div>
        <ol class="qs">
          <li><i>1</i>What does it cost in a typical month, device included?</li>
          <li><i>2</i>Which day are payouts sent?</li>
          <li><i>3</i>Does it print a receipt for every sale?</li>
        </ol>
        <div class="more">+ 2 more in the guide</div>
      </div>`,
  },
  "card-machine-cost": {
    topic: "Costs and fees",
    title: "How much does a card machine cost?",
    sub: "The device, the fee on every payment and the monthly charges",
    card: `
      <div class="card wide">
        <div class="tag">Illustrative example</div>
        <div class="rows">${rows([
          ["Percentage: €3,000 × 1.5%", "€45.00"],
          ["Fixed: 200 payments × €0.05", "€10.00"],
          ["Device rent", "€25.00"],
        ])}</div>
        <div class="total"><span>Total for the year</span><b>€960</b></div>
      </div>
      <div class="chip float-a">Compare the yearly total, not the sticker price</div>`,
  },
  "card-machine-for-cafes": {
    topic: "Industry guides",
    title: "Card machine for cafés",
    sub: "What a coffee shop really needs",
    photo: "industries/cafes.jpg",
    position: "center 55%",
    card: `
      <div class="card">
        <div class="approved"><i>${check}</i>Payment approved</div>
        <div class="pills"><span>Card</span><span>Phone</span><span>Cash</span></div>
        <div class="note">Card and cash in one total at night</div>
      </div>`,
  },
  "card-machine-for-hairdressers": {
    topic: "Industry guides",
    title: "Card machine for hairdressers",
    sub: "At the chair or on a home visit",
    photo: "industries/beauty-salon.jpg",
    position: "center 45%",
    card: `
      <div class="card">
        <div class="tag">Reminder · the day before</div>
        <div class="bubble">Hi Anna, see you tomorrow at 10:00 for a cut. I take card, phone and cash, and you get a receipt on the day.</div>
      </div>`,
  },
  "card-machine-for-market-stalls": {
    topic: "Industry guides",
    title: "Card machine for market stalls",
    sub: "What to check before the first customer",
    photo: "industries/events.jpg",
    position: "center 40%",
    card: checklist("Market day: before the gates open", [
      ["Signal tested at the pitch", true],
      ["Card machine charged", true],
      ["Float counted", true],
      ["Prices on show", false],
    ]),
  },
  "opening-a-cafe-checklist": {
    topic: "Industry guides",
    title: "Opening a café?",
    sub: "The money checklist to finish before day one",
    photo: "proof/cafe.jpg",
    position: "center 50%",
    card: `
      <div class="card">
        <div class="tag">Price every cup</div>
        <div class="rows">${rows([
          ["Coffee, milk, cup and lid", "0.80"],
          ["Menu price", "3.00"],
        ])}</div>
        <div class="total"><span>Left for rent, staff and profit</span><b>2.20</b></div>
      </div>`,
  },
  "salon-cancellation-policy": {
    topic: "Industry guides",
    title: "Salon cancellation policy",
    sub: "A template clients actually keep",
    card: `
      <div class="card wide paper">
        <div class="tag">Cancellation policy</div>
        <p class="policy">Free to cancel or move up to 24&nbsp;hours before. Later than that, or no-show: <span class="fill">your fee</span></p>
      </div>
      <div class="chip float-b"><b>24 h</b> notice, said when they book</div>`,
  },
  "verifactu-obligatorio": {
    lang: "es",
    topic: "VeriFactu",
    title: "¿VeriFactu es obligatorio?",
    sub: "Cuándo y para quién",
    card: `
      <div class="card ticket">
        <div class="tag">Factura simplificada</div>
        <div class="rows">${rows([
          ["Café con leche", "1,80 €"],
          ["Tostada", "2,50 €"],
        ])}</div>
        <div class="total"><span>Total</span><b>4,30 €</b></div>
        <div class="qr-line"><span class="qr">${qr()}</span><span>Código QR en cada ticket<small>VERI*FACTU</small></span></div>
      </div>`,
  },
};

/* A decorative QR-like block (not a real code: nothing to scan). */
function qr() {
  const n = 17;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x, y) => {
    const fx = x < 5 ? x : x >= n - 5 ? x - (n - 5) : -1;
    const fy = y < 5 ? y : y >= n - 5 ? y - (n - 5) : -1;
    if (fx < 0 || fy < 0 || (x >= n - 5 && y >= n - 5)) return null;
    return fx === 0 || fx === 4 || fy === 0 || fy === 4 || (fx === 2 && fy === 2);
  };
  let cells = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const f = finder(x, y);
      if (f ?? rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" fill="currentColor">${cells}</svg>`;
}

/* ── the page ───────────────────────────────────────────────────────────── */

const page = (c) => `<!doctype html>
<html lang="${c.lang ?? "en"}"><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${FONT}) format("woff2"); font-weight: 100 900; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: Inter; src: url(${FONT_EXT}) format("woff2"); font-weight: 100 900; unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1EFF, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1200px; height: 630px; }
body { font-family: Inter, sans-serif; color: #1d1d1f; -webkit-font-smoothing: antialiased; position: relative; overflow: hidden; background: #f3eefc; }

/* the brand panel */
.panel {
  position: absolute; inset: 0 auto 0 0; width: 580px; z-index: 2;
  background: linear-gradient(155deg, #5a19b5 0%, #6a26d0 55%, #7b3ce8 100%);
  color: #fff; padding: 58px 60px 52px; display: flex; flex-direction: column; overflow: hidden;
}
.panel .mark { position: absolute; right: -120px; bottom: -150px; width: 430px; height: 430px; color: rgba(255,255,255,0.07); }
.panel .mark svg { width: 100%; height: 100%; }
.topic { font-size: 17px; font-weight: 650; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.72); }
h1 { margin-top: 26px; font-size: 62px; line-height: 1.04; font-weight: 750; letter-spacing: -0.035em; text-wrap: balance; }
.sub { margin-top: 22px; font-size: 25px; line-height: 1.3; font-weight: 450; color: #dccbff; max-width: 440px; text-wrap: balance; }
.foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; position: relative; }
.foot .logo svg { height: 27px; width: auto; display: block; }
.foot span { font-size: 16px; font-weight: 600; letter-spacing: 0.02em; color: rgba(255,255,255,0.62); }

/* the right side: a photo, or a tinted field with a dot grid */
.side { position: absolute; inset: 0 0 0 580px; }
.side.photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.side.photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(40,10,90,0.28), rgba(40,10,90,0) 45%), linear-gradient(0deg, rgba(20,5,45,0.35), rgba(20,5,45,0) 55%); }
.side.field { background: radial-gradient(circle at 70% 30%, #ffffff 0, #f3eefc 55%, #e9defb 100%); }
.side.field::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(rgba(90,25,181,0.16) 1.4px, transparent 1.6px); background-size: 26px 26px; mask-image: radial-gradient(circle at 60% 50%, #000 0, transparent 75%); }

/* the card, floating over the seam like the receipt on the home page */
.stage { position: absolute; inset: 0 0 0 580px; z-index: 3; display: grid; place-items: center; }
.card {
  position: relative; width: 400px; background: #fff; border-radius: 24px; padding: 28px 30px;
  box-shadow: 0 40px 70px -28px rgba(30, 6, 70, 0.55), 0 2px 6px rgba(30, 6, 70, 0.08);
  transform: rotate(-2deg);
}
.card.wide { width: 470px; }
.tag { font-size: 14px; font-weight: 650; letter-spacing: 0.1em; text-transform: uppercase; color: #5a19b5; }
.rows { margin-top: 18px; display: grid; gap: 12px; }
.row { display: flex; justify-content: space-between; gap: 18px; font-size: 19px; color: #4a4a52; padding-bottom: 12px; border-bottom: 1.5px dashed #e4e0ec; }
.row b { color: #1d1d1f; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
.total { margin-top: 14px; display: flex; justify-content: space-between; align-items: baseline; gap: 18px; }
.total span { font-size: 18px; font-weight: 600; color: #1d1d1f; max-width: 220px; line-height: 1.25; }
.total b { font-size: 40px; font-weight: 800; letter-spacing: -0.03em; color: #5a19b5; font-variant-numeric: tabular-nums; }
.chip {
  position: absolute; background: #1d1d1f; color: #fff; border-radius: 999px; padding: 14px 22px;
  font-size: 17px; font-weight: 600; box-shadow: 0 20px 40px -18px rgba(0,0,0,0.5); white-space: nowrap;
}
.chip b { color: #cdb5ff; font-weight: 800; }
.float-a { left: 90px; bottom: 74px; transform: rotate(1.5deg); }
.float-b { right: 70px; bottom: 92px; transform: rotate(2deg); }

.qs { list-style: none; margin-top: 18px; display: grid; gap: 14px; }
.qs li { display: flex; gap: 14px; font-size: 19px; line-height: 1.32; color: #2c2c33; }
.qs i { flex: none; width: 30px; height: 30px; border-radius: 50%; background: #f0e8fd; color: #5a19b5; font-style: normal; font-weight: 800; font-size: 15px; display: grid; place-items: center; margin-top: -2px; }
.more { margin-top: 16px; font-size: 15px; font-weight: 600; color: #8a8693; }

.checks { list-style: none; margin-top: 18px; display: grid; gap: 14px; }
.checks li { display: flex; align-items: center; gap: 14px; font-size: 20px; color: #2c2c33; }
.checks i { flex: none; width: 28px; height: 28px; border-radius: 8px; border: 2px solid #d9d3e5; display: grid; place-items: center; color: #fff; }
.checks li.done i { background: #5a19b5; border-color: #5a19b5; }
.checks i svg { width: 18px; height: 18px; }

.approved { display: flex; align-items: center; gap: 14px; font-size: 24px; font-weight: 700; letter-spacing: -0.01em; }
.approved i { width: 42px; height: 42px; border-radius: 50%; background: #e7f7ee; color: #1f9d55; display: grid; place-items: center; }
.approved i svg { width: 24px; height: 24px; }
.pills { display: flex; gap: 10px; margin-top: 20px; }
.pills span { padding: 9px 18px; border-radius: 999px; background: #f0e8fd; color: #5a19b5; font-weight: 650; font-size: 17px; }
.note { margin-top: 18px; font-size: 17px; color: #6b6875; }

.bubble { margin-top: 16px; background: #f0e8fd; border-radius: 20px 20px 20px 6px; padding: 18px 20px; font-size: 19px; line-height: 1.42; color: #2c2c33; }

.paper .policy { margin-top: 16px; font-size: 24px; line-height: 1.42; font-weight: 500; color: #1d1d1f; letter-spacing: -0.01em; }
.fill { display: inline-block; padding: 0 10px; border-radius: 8px; background: #f0e8fd; color: #5a19b5; font-weight: 650; border: 1.5px dashed #b99be9; }

.ticket { width: 380px; font-variant-numeric: tabular-nums; }
.qr-line { margin-top: 20px; padding-top: 18px; border-top: 1.5px dashed #e4e0ec; display: flex; align-items: center; gap: 18px; font-size: 17px; font-weight: 600; color: #2c2c33; line-height: 1.3; }
.qr-line small { display: block; margin-top: 4px; font-size: 13px; font-weight: 700; letter-spacing: 0.1em; color: #5a19b5; }
.qr { width: 78px; height: 78px; flex: none; color: #1d1d1f; }
.qr svg { width: 100%; height: 100%; display: block; }
</style></head>
<body>
  <div class="panel">
    <div class="mark">${MARK}</div>
    <div class="topic">${c.topic}</div>
    <h1>${c.title}</h1>
    ${c.sub ? `<p class="sub">${c.sub}</p>` : ""}
    <div class="foot"><div class="logo">${LOGO}</div><span>Blog</span></div>
  </div>
  ${
    c.photo
      ? `<div class="side photo"><img src="${photo(c.photo)}" style="object-position:${c.position ?? "center"}" alt=""></div>`
      : `<div class="side field"></div>`
  }
  <div class="stage">${c.card}</div>
</body></html>`;

/* ── render ─────────────────────────────────────────────────────────────── */

const only = process.argv.slice(2);
const slugs = only.length ? only : Object.keys(COVERS);
const unknown = slugs.filter((s) => !COVERS[s]);
if (unknown.length) {
  console.error(`No cover defined for: ${unknown.join(", ")}`);
  process.exit(1);
}

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const slug of slugs) {
  await tab.setContent(page(COVERS[slug]), { waitUntil: "load" });
  await tab.evaluate(() => document.fonts.ready);
  const out = pub(`blog/img/${slug}-1200x630.png`);
  const shot = await tab.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  // the same pixels, compressed harder: about half the size of the screenshot
  const { size } = await sharp(shot).png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 }).toFile(out);
  console.log(`✓ ${out.slice(ROOT.length + 1)}  ${Math.round(size / 1024)} KB`);
}
await browser.close();
