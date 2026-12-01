/* Country / region model. Pure data – safe to import from both server and
   client. The chosen country lives in the `so_country` cookie; language in
   `so_lang`. Content across the site adapts to the country's capabilities
   (fiscal register, Verifactu, currency) rather than being one-size-fits-all. */

export type CountryCode = "mt" | "es" | "cy" | "sk" | "uk";
/* uk is Ukrainian (ISO 639-1) – not the United Kingdom, whose country code
   happens to be the same two letters. */
export type Lang = "en" | "es" | "uk" | "ru";

export interface Country {
  code: CountryCode;
  /** English display name */
  name: string;
  /** Native name, shown as a subtle secondary label in the picker */
  nativeName?: string;
  flag: string; // emoji
  currency: "EUR" | "GBP";
  currencySymbol: "€" | "£";
  /** Supported languages, first entry is the default for that country */
  languages: Lang[];
  /** Has an on-device fiscal register (Cashbox) requirement/offering */
  fiscal: boolean;
  /** Spain-specific Verifactu programme */
  verifactu: boolean;
  /** Short line shown under the country in the picker */
  tagline: string;
  /** Optional badge, e.g. "Live" or "Verifactu 2027" */
  badge?: string;
}

export const COUNTRIES: Country[] = [
  {
    code: "mt",
    name: "Malta",
    flag: "🇲🇹",
    currency: "EUR",
    currencySymbol: "€",
    languages: ["en"],
    fiscal: true,
    verifactu: false,
    tagline: "VAT-approved fiscal device — live today.",
    badge: "Live",
  },
  {
    code: "es",
    name: "Spain",
    nativeName: "España",
    flag: "🇪🇸",
    currency: "EUR",
    currencySymbol: "€",
    languages: ["en", "es", "uk", "ru"],
    fiscal: true,
    verifactu: true,
    tagline: "Verifactu-ready ahead of the 2027 deadline.",
    badge: "Verifactu 2027",
  },
  {
    code: "cy",
    name: "Cyprus",
    nativeName: "Κύπρος",
    flag: "🇨🇾",
    currency: "EUR",
    currencySymbol: "€",
    languages: ["en"],
    fiscal: true,
    verifactu: false,
    tagline: "Card payments and fiscal receipts on one device.",
  },
  {
    code: "sk",
    name: "Slovakia",
    nativeName: "Slovensko",
    flag: "🇸🇰",
    currency: "EUR",
    currencySymbol: "€",
    languages: ["en"],
    fiscal: true,
    verifactu: false,
    tagline: "A payment terminal for your counter.",
  },
  {
    code: "uk",
    name: "United Kingdom",
    flag: "🇬🇧",
    currency: "GBP",
    currencySymbol: "£",
    languages: ["en"],
    fiscal: false,
    verifactu: false,
    tagline: "Card payments and business tools — no fiscal register.",
  },
];

export const DEFAULT_COUNTRY_CODE: CountryCode = "mt";

export const COUNTRY_MAP: Record<CountryCode, Country> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c]),
) as Record<CountryCode, Country>;

export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  es: "Español",
  uk: "Українська",
  ru: "Русский",
};

export function isCountryCode(v: string | undefined | null): v is CountryCode {
  // own keys only – `in` would also accept "toString" and the like from the prototype
  return !!v && Object.hasOwn(COUNTRY_MAP, v);
}

export function isLang(v: string | undefined | null): v is Lang {
  return v === "en" || v === "es" || v === "uk" || v === "ru";
}

export function getCountry(code: string | undefined | null): Country {
  return isCountryCode(code) ? COUNTRY_MAP[code] : COUNTRY_MAP[DEFAULT_COUNTRY_CODE];
}

/** Whether the fiscal cash register is offered/promoted for this country.
    Today that's Malta only – the VAT-approved device is live there. Other fiscal
    markets (e.g. Spain's Verifactu) keep their compliance messaging, but the
    cash register itself is not sold there yet, so it's kept out of the UI. */
export function promotesRegister(country: Country): boolean {
  return country.code === "mt";
}

export type TerminalModel = "bank-pro" | "bank-pro-s" | "bank";

/** IRONCLAD PRODUCT RULE (business, do not change without explicit sign-off):
 *  – Malta shows ONLY the SmartOne Bank Pro S (dual-screen). Nothing else.
 *  – Spain shows ONLY the SmartOne Bank (5″) – signed off by David, 16.11.2026.
 *  – EVERY other country shows ONLY the SmartOne Bank Pro.
 *  This governs the device on /product/terminals (its photos, name and specs)
 *  and the register device shown on Malta's cash-register page. One device per
 *  country, always – never mix models on a single market. */
export function terminalModel(country: Country): TerminalModel {
  if (country.code === "mt") return "bank-pro-s";
  if (country.code === "es") return "bank";
  return "bank-pro";
}

/* `dir` is versioned: replacing a photo in place keeps its URL, so browsers and
   the Next image cache (4h, must-revalidate) keep serving the old file. When a
   model's shots are re-shot, drop them in a new /vN folder and bump the path
   here — that changes the URL and every cache misses. Query-string busting is
   not an option: next/image rejects a src with a query. */
export const TERMINAL_MODELS: Record<TerminalModel, { name: string; dir: string; dual: boolean }> = {
  "bank-pro": { name: "SmartOne Bank Pro", dir: "/pos/bank-pro", dual: false },
  "bank-pro-s": { name: "SmartOne Bank Pro S", dir: "/pos/bank-pro-s/v2", dual: true },
  bank: { name: "SmartOne Bank", dir: "/pos/bank", dual: false },
};

/* The terminal cut-out on the homepage – the hero, the "Why no one else does
   this" rows and the quiz result – is the Bank Pro S in every market. Shot
   from the operator's side its second screen doesn't show, and the Bank Pro
   has no photo with the current cash-register app (owner's call, 14.10.2026).
   This is a picture, not the product rule above: the product pages still show
   each market its own model through terminalModel(). */
export const SHOWCASE_DEVICE = `${TERMINAL_MODELS["bank-pro-s"].dir}/hero.webp`;

export const COUNTRY_COOKIE = "so_country";

/* Pages written for one market. A visitor on /malta/* sees the site as Malta –
   page, navigation, footer and the call-back form – whatever so_country says,
   and so_country is not touched: the visitor chose a page, not a country (the
   cookie is written only on an actual choice – the picker, or a link with
   ?country= – as /cookies says). proxy.ts
   forwards the market to server components in MARKET_HEADER; client
   components get it from the pathname through useCountry(); /api/leads reads
   it from the page the lead was sent from. */
export const MARKET_HEADER = "x-so-market";

export function marketForPath(pathname: string | null | undefined): CountryCode | null {
  if (!pathname) return null;
  if (pathname === "/malta" || pathname.startsWith("/malta/")) return "mt";
  return null;
}
export const LANG_COOKIE = "so_lang";
/** Lifetime of so_country / so_lang – 6 months, as /cookies states. */
export const PREF_COOKIE_MAX_AGE = 60 * 60 * 24 * 182;

/* The currency as a word, for copy like "every fee shown in euros". Keeps
   GBP markets from being told their fees are in euros. */
export function currencyWord(country: Country, lang: Lang): string {
  if (country.currency === "GBP") return { en: "pounds", es: "libras", uk: "фунтах", ru: "фунтах" }[lang];
  return { en: "euros", es: "euros", uk: "євро", ru: "евро" }[lang];
}
