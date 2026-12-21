// Renders the blog covers – public/blog/img/<slug>-1200x630.png – from the
// list below: the article's topic and a short headline on the brand panel,
// and next to it a photo from the site or a plain tinted field, with one card
// that shows something from the article itself. A translated article gets
// its own, <slug>-<lang>-1200x630.png, from the texts in
// blog-covers.i18n.json.
//
//   node scripts/blog-covers.mjs                  all covers and translations
//   node scripts/blog-covers.mjs <slug>…          only these (article's language)
//   node scripts/blog-covers.mjs <slug>.<lang>…   one translation (<slug>.* all)
//   node scripts/blog-covers.mjs --versions       only lib/blog/covers.json
//
// After every run it rewrites lib/blog/covers.json – a hash of all the cover
// files, which the site puts in every cover's URL (?v=…) so a redrawn cover
// reaches browsers and link previews at once. Commit it with the images.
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
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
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
const FONT_CYR = dataUri(join(ROOT, "node_modules/@fontsource-variable/inter/files/inter-cyrillic-wght-normal.woff2"), "font/woff2");
const FONT_CYR_EXT = dataUri(join(ROOT, "node_modules/@fontsource-variable/inter/files/inter-cyrillic-ext-wght-normal.woff2"), "font/woff2");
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

/* A numbered list – q1…q3, with an optional "more" line under it. */
const numbered = (t) => `
  <div class="card">
    <div class="tag">${t.tag}</div>
    <ol class="qs">
      <li><i>1</i>${t.q1}</li>
      <li><i>2</i>${t.q2}</li>
      <li><i>3</i>${t.q3}</li>
    </ol>
    ${t.more ? `<div class="more">${t.more}</div>` : ""}
  </div>`;

/* Each cover: its texts in the article's language (`text`), and the card
   built from them. The translations of the texts are in
   blog-covers.i18n.json ({ slug: { lang: { …the same keys } } }); every
   translated article gets its own cover from them. */
const COVERS = {
  "card-machine-for-small-business": {
    photo: "industries/retail.jpg",
    position: "center 40%",
    text: {
      topic: "Choosing a card machine",
      title: "Card machine for small business",
      sub: "What to compare before you choose",
      tag: "5 questions for every provider",
      q1: "What does it cost in a typical month, device included?",
      q2: "Which day are payouts sent?",
      q3: "Does it print a receipt for every sale?",
      more: "+ 2 more in the guide",
    },
    card: (t) => `
      <div class="card">
        <div class="tag">${t.tag}</div>
        <ol class="qs">
          <li><i>1</i>${t.q1}</li>
          <li><i>2</i>${t.q2}</li>
          <li><i>3</i>${t.q3}</li>
        </ol>
        <div class="more">${t.more}</div>
      </div>`,
  },
  "card-machine-cost": {
    text: {
      topic: "Costs and fees",
      title: "How much does a card machine cost?",
      sub: "The device, the fee on every payment and the monthly charges",
      tag: "Illustrative example",
      r1: "Percentage: €3,000 × 1.5%",
      v1: "€45.00",
      r2: "Fixed: 200 payments × €0.05",
      v2: "€10.00",
      r3: "Device rent",
      v3: "€25.00",
      total: "Total for the year",
      totalValue: "€960",
      chip: "Compare the yearly total, not the sticker price",
    },
    card: (t) => `
      <div class="card wide">
        <div class="tag">${t.tag}</div>
        <div class="rows">${rows([
          [t.r1, t.v1],
          [t.r2, t.v2],
          [t.r3, t.v3],
        ])}</div>
        <div class="total"><span>${t.total}</span><b>${t.totalValue}</b></div>
      </div>
      <div class="chip float-a">${t.chip}</div>`,
  },
  "card-machine-for-cafes": {
    photo: "industries/cafes.jpg",
    position: "center 55%",
    text: {
      topic: "Industry guides",
      title: "Card machine for cafés",
      sub: "What a coffee shop really needs",
      approved: "Payment approved",
      pill1: "Card",
      pill2: "Phone",
      pill3: "Cash",
      note: "Card and cash in one total at night",
    },
    card: (t) => `
      <div class="card">
        <div class="approved"><i>${check}</i>${t.approved}</div>
        <div class="pills"><span>${t.pill1}</span><span>${t.pill2}</span><span>${t.pill3}</span></div>
        <div class="note">${t.note}</div>
      </div>`,
  },
  "card-machine-for-hairdressers": {
    photo: "industries/beauty-salon.jpg",
    position: "center 45%",
    text: {
      topic: "Industry guides",
      title: "Card machine for hairdressers",
      sub: "At the chair or on a home visit",
      tag: "Reminder · the day before",
      bubble: "Hi Anna, see you tomorrow at 10:00 for a cut. I take card, phone and cash, and you get a receipt on the day.",
    },
    card: (t) => `
      <div class="card">
        <div class="tag">${t.tag}</div>
        <div class="bubble">${t.bubble}</div>
      </div>`,
  },
  "card-machine-for-market-stalls": {
    photo: "industries/events.jpg",
    position: "center 40%",
    text: {
      topic: "Industry guides",
      title: "Card machine for market stalls",
      sub: "What to check before the first customer",
      tag: "Market day: before the gates open",
      c1: "Signal tested at the pitch",
      c2: "Card machine charged",
      c3: "Float counted",
      c4: "Prices on show",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, false],
      ]),
  },
  "opening-a-cafe-checklist": {
    photo: "proof/cafe.jpg",
    position: "center 50%",
    text: {
      topic: "Industry guides",
      title: "Opening a café?",
      sub: "The money checklist to finish before day one",
      tag: "Price every cup",
      r1: "Coffee, milk, cup and lid",
      v1: "0.80",
      r2: "Menu price",
      v2: "3.00",
      total: "Left for rent, staff and profit",
      totalValue: "2.20",
    },
    card: (t) => `
      <div class="card">
        <div class="tag">${t.tag}</div>
        <div class="rows">${rows([
          [t.r1, t.v1],
          [t.r2, t.v2],
        ])}</div>
        <div class="total"><span>${t.total}</span><b>${t.totalValue}</b></div>
      </div>`,
  },
  "salon-cancellation-policy": {
    text: {
      topic: "Industry guides",
      title: "Salon cancellation policy",
      sub: "A template clients actually keep",
      tag: "Cancellation policy",
      policy: 'Free to cancel or move up to 24&nbsp;hours before. Later than that, or no-show: <span class="fill">your fee</span>',
      chip: "<b>24 h</b> notice, said when they book",
    },
    card: (t) => `
      <div class="card wide paper">
        <div class="tag">${t.tag}</div>
        <p class="policy">${t.policy}</p>
      </div>
      <div class="chip float-b">${t.chip}</div>`,
  },
  "verifactu-obligatorio": {
    lang: "es",
    text: {
      topic: "VeriFactu",
      title: "¿VeriFactu es obligatorio?",
      sub: "Cuándo y para quién",
      tag: "Factura simplificada",
      r1: "Café con leche",
      v1: "1,80 €",
      r2: "Tostada",
      v2: "2,50 €",
      totalValue: "4,30 €",
      qr: "Código QR en cada ticket",
    },
    card: (t) => `
      <div class="card ticket">
        <div class="tag">${t.tag}</div>
        <div class="rows">${rows([
          [t.r1, t.v1],
          [t.r2, t.v2],
        ])}</div>
        <div class="total"><span>Total</span><b>${t.totalValue}</b></div>
        <div class="qr-line"><span class="qr">${qr()}</span><span>${t.qr}<small>VERI*FACTU</small></span></div>
      </div>`,
  },
  "tpv-verifactu": {
    lang: "es",
    text: {
      topic: "VeriFactu",
      title: "¿Qué TPV cumple VeriFactu?",
      sub: "Lo que hay que pedir antes de firmar",
      tag: "Pregunta antes de firmar",
      q1: "¿En qué modalidad funciona?",
      q2: "¿El ticket sale con código QR?",
      q3: "¿La adaptación está incluida?",
      more: "+ 4 más en la guía",
    },
    card: (t) => numbered(t),
  },
  "vat-receipt-books-malta": {
    photo: "proof/shop.jpg",
    position: "center 30%",
    text: {
      topic: "Malta",
      title: "VAT receipt books or a fiscal cash register",
      sub: "What Malta expects on the counter",
      tag: "Three ways to a fiscal receipt",
      q1: "An approved fiscal cash register",
      q2: "A computerised POS with an EXO number",
      q3: "A VAT fiscal receipt book, written by hand",
    },
    card: (t) => numbered(t),
  },
  "exo-number-malta": {
    text: {
      topic: "Malta",
      title: "How to apply for an EXO number",
      sub: "Step by step, for a business in Malta",
      tag: "EXO application",
      c1: "Software supplier certificate",
      c2: "Auditor certificate",
      c3: "Online application",
      c4: "Published timeline: about 21 days",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, false],
      ]),
  },
  "card-machine-contract": {
    text: {
      topic: "Choosing a card machine",
      title: "Card machine contract",
      sub: "The terms that cost money later",
      tag: "Read before you sign",
      q1: "How long is the minimum term?",
      q2: "Does it renew by itself?",
      q3: "What does a quiet month cost?",
      more: "+ 3 more in the guide",
    },
    card: (t) => numbered(t),
  },
  "contrato-de-datafono": {
    lang: "es",
    text: {
      topic: "Cómo elegir datáfono",
      title: "Contrato de datáfono",
      sub: "Las cláusulas que cuestan dinero después",
      tag: "Léelo antes de firmar",
      q1: "¿Cuánto dura la permanencia?",
      q2: "¿Se renueva solo?",
      q3: "¿Cuánto cuesta un mes flojo?",
      more: "+ 3 más en la guía",
    },
    card: (t) => numbered(t),
  },
  "cash-float": {
    photo: "industries/bakery.jpg",
    position: "center 50%",
    text: {
      topic: "Running the till",
      title: "Cash float",
      sub: "How much to start the day with, and in what coins",
      tag: "The float, every day",
      c1: "Sized on the busiest early hour",
      c2: "Small notes and the coins you need",
      c3: "Counted in at open",
      c4: "Counted out at close",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, false],
      ]),
  },
  "fondo-de-caja": {
    lang: "es",
    photo: "industries/bakery.jpg",
    position: "center 50%",
    text: {
      topic: "Gestión de caja",
      title: "Fondo de caja",
      sub: "Cuánto dejar al abrir, y en qué monedas",
      tag: "El fondo, cada día",
      c1: "Calculado sobre la hora punta",
      c2: "Billetes pequeños y las monedas justas",
      c3: "Contado al abrir",
      c4: "Contado al cerrar",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, false],
      ]),
  },
  "card-terminal-vs-cash-register": {
    photo: "industries/grocery.jpg",
    position: "center 50%",
    text: {
      topic: "Choosing a card machine",
      title: "Card terminal, cash register or receipt printer?",
      sub: "What you actually need",
      tag: "Three jobs at the counter",
      r1: "Card terminal",
      v1: "takes the payment",
      r2: "Cash register",
      v2: "records the sale",
      r3: "Receipt printer",
      v3: "prints the paper",
    },
    card: (t) => `
      <div class="card wide">
        <div class="tag">${t.tag}</div>
        <div class="rows">${rows([
          [t.r1, t.v1],
          [t.r2, t.v2],
          [t.r3, t.v3],
        ])}</div>
      </div>`,
  },
  "datafono-o-tpv": {
    lang: "es",
    photo: "industries/grocery.jpg",
    position: "center 50%",
    text: {
      topic: "Cómo elegir datáfono",
      title: "¿Datáfono, TPV o caja registradora?",
      sub: "Qué necesitas de verdad",
      tag: "Tres trabajos en el mostrador",
      r1: "Datáfono",
      v1: "cobra",
      r2: "Caja o TPV",
      v2: "registra la venta",
      r3: "Impresora",
      v3: "imprime el ticket",
    },
    card: (t) => `
      <div class="card wide">
        <div class="tag">${t.tag}</div>
        <div class="rows">${rows([
          [t.r1, t.v1],
          [t.r2, t.v2],
          [t.r3, t.v3],
        ])}</div>
      </div>`,
  },
  "end-of-day-close": {
    text: {
      topic: "Running the till",
      title: "End of day",
      sub: "Why the till, the cards and the cash do not match",
      tag: "Close in this order",
      c1: "Float out",
      c2: "Cash",
      c3: "Cards",
      c4: "Refunds",
      c5: "Difference written down",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, true],
        [t.c5, false],
      ]),
  },
  "arqueo-de-caja": {
    lang: "es",
    text: {
      topic: "Gestión de caja",
      title: "Arqueo de caja",
      sub: "Por qué no cuadran la caja, las tarjetas y el efectivo",
      tag: "Cierra en este orden",
      c1: "Fondo fuera",
      c2: "Efectivo",
      c3: "Tarjetas",
      c4: "Devoluciones",
      c5: "Diferencia anotada",
    },
    card: (t) =>
      checklist(t.tag, [
        [t.c1, true],
        [t.c2, true],
        [t.c3, true],
        [t.c4, true],
        [t.c5, false],
      ]),
  },
};

const I18N = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "blog-covers.i18n.json"), "utf8"));
const BLOG = { en: "Blog", es: "Blog", uk: "Блог", ru: "Блог" };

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

const page = (c, lang, t) => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${FONT}) format("woff2"); font-weight: 100 900; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: Inter; src: url(${FONT_EXT}) format("woff2"); font-weight: 100 900; unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1EFF, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
@font-face { font-family: Inter; src: url(${FONT_CYR}) format("woff2"); font-weight: 100 900; unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: Inter; src: url(${FONT_CYR_EXT}) format("woff2"); font-weight: 100 900; unicode-range: U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F; }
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
.chip.long { white-space: normal; max-width: 470px; line-height: 1.3; border-radius: 22px; }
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
    <div class="topic">${t.topic}</div>
    <h1>${t.title}</h1>
    ${t.sub ? `<p class="sub">${t.sub}</p>` : ""}
    <div class="foot"><div class="logo">${LOGO}</div><span>${BLOG[lang]}</span></div>
  </div>
  ${
    c.photo
      ? `<div class="side photo"><img src="${photo(c.photo)}" style="object-position:${c.position ?? "center"}" alt=""></div>`
      : `<div class="side field"></div>`
  }
  <div class="stage">${c.card(t)}</div>
</body></html>`;

/* ── render ─────────────────────────────────────────────────────────────── */

/* lib/blog/covers.json: { "v": "<hash>" }, one hash over every cover in
   public/blog/img (names and pixels) – one version for all of them, since
   Next allows only 25 image patterns (next.config.ts). */
function writeVersions() {
  const dir = pub("blog/img");
  const files = readdirSync(dir).filter((f) => f.endsWith("-1200x630.png")).sort();
  const hash = createHash("sha256");
  for (const f of files) hash.update(f).update(readFileSync(join(dir, f)));
  const v = hash.digest("hex").slice(0, 10);
  writeFileSync(join(ROOT, "lib/blog/covers.json"), JSON.stringify({ v }, null, 2) + "\n");
  console.log(`✓ lib/blog/covers.json  v=${v} (${files.length} covers)`);
}
if (process.argv.includes("--versions")) {
  writeVersions();
  process.exit(0);
}

/* What to render: every cover and every translation, or only the ones
   named – "<slug>" is the cover in the article's language, "<slug>.<lang>"
   one translation, "<slug>.*" all of an article's. */
const all = Object.entries(COVERS).flatMap(([slug, c]) => [
  { slug, lang: c.lang ?? "en", t: c.text, out: `${slug}-1200x630.png` },
  ...Object.entries(I18N[slug] ?? {}).map(([lang, t]) => ({ slug, lang, t, out: `${slug}-${lang}-1200x630.png` })),
]);
const only = process.argv.slice(2);
const jobs = only.length
  ? all.filter((j) => only.some((o) => o === j.slug || o === `${j.slug}.${j.lang}` || o === `${j.slug}.*`))
  : all;
const unknown = only.filter((o) => !all.some((j) => o === j.slug || o === `${j.slug}.${j.lang}` || o === `${j.slug}.*`));
if (unknown.length) {
  console.error(`No cover defined for: ${unknown.join(", ")}`);
  process.exit(1);
}
for (const j of jobs) {
  const missing = Object.keys(COVERS[j.slug].text).filter((k) => !j.t[k]);
  if (missing.length) {
    console.error(`${j.slug}.${j.lang}: no text for ${missing.join(", ")}`);
    process.exit(1);
  }
}

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const j of jobs) {
  await tab.setContent(page(COVERS[j.slug], j.lang, j.t), { waitUntil: "load" });
  await tab.evaluate(() => document.fonts.ready);
  /* A longer title (translations run longer than English) steps the headline
     down until the panel has room for it, and a long chip may wrap. */
  const fit = await tab.evaluate(() => {
    const h1 = document.querySelector("h1");
    const last = document.querySelector(".sub") ?? h1;
    const foot = document.querySelector(".foot");
    const fits = () => last.getBoundingClientRect().bottom + 30 <= foot.getBoundingClientRect().top;
    let size = 62;
    while (!fits() && size > 40) h1.style.fontSize = `${(size -= 2)}px`;
    for (const chip of document.querySelectorAll(".chip"))
      if (chip.getBoundingClientRect().right > 1170) chip.classList.add("long");
    const over = [...document.querySelectorAll(".card, .chip")].some((el) => {
      const r = el.getBoundingClientRect();
      return r.top < 10 || r.bottom > 620 || r.right > 1190;
    });
    return { size, fits: fits(), over };
  });
  if (!fit.fits || fit.over) console.warn(`! ${j.out}: ${!fit.fits ? "the title doesn't fit the panel" : "the card runs off the image"}`);
  const out = pub(`blog/img/${j.out}`);
  const shot = await tab.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  // the same pixels, compressed harder: about half the size of the screenshot
  const { size } = await sharp(shot).png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 }).toFile(out);
  console.log(`✓ ${out.slice(ROOT.length + 1)}  ${Math.round(size / 1024)} KB${fit.size < 62 ? `  (title at ${fit.size}px)` : ""}`);
}
await browser.close();
writeVersions();
