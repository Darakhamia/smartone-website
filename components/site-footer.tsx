import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/site-nav";
import { FooterRegion } from "@/components/country/footer-region";
import { CookieSettingsLink } from "@/components/legal/cookie-settings-link";
import { getActiveCountry, getActiveLang } from "@/lib/country-server";
import { DICT, tr } from "@/lib/dictionaries";
import { promotesRegister } from "@/lib/countries";
import { COMPANY, emiPartner } from "@/lib/legal";
import { API_DOCS_URL } from "@/lib/links";

/* `blog`: whether /blog has a live article yet – worked out once in the layout. */
export async function SiteFooter({ blog = false }: { blog?: boolean }) {
  const country = await getActiveCountry();
  const lang = await getActiveLang();
  const t = DICT[lang].footer;
  const region =
    country.code === "es"
      ? tr(lang, "Ready for Verifactu", "Preparado para Verifactu", "Готовність до Verifactu", "Готовность к Verifactu")
      : tr(lang, "Connected payments across Europe", "Pagos conectados en toda Europa", "Зв’язані платежі по всій Європі", "Связанные платежи по всей Европе");
  const l = tr(
    lang,
    {
      paymentsFiscal: "Payments & Fiscal",
      payments: "Payments",
      horeca: "HoReCa",
      cardReader: "Card reader",
      cashRegister: "Cash register",
      maltaRegister: "Fiscal cash register in Malta",
      maltaCompare: "Compare providers in Malta",
      whatIs: "What it is",
      apiDocs: "API docs",
      pricing: "Pricing",
      about: "About",
      industries: "Industries",
      blog: "Blog",
      contact: "Contact",
      privacy: "Privacy Policy",
      cookies: "Cookie Policy",
      cookieSettings: "Cookie settings",
      imprint: "Legal Notice",
    },
    {
      paymentsFiscal: "Pagos y fiscal",
      payments: "Pagos",
      horeca: "HoReCa",
      cardReader: "Datáfono",
      cashRegister: "Caja registradora",
      maltaRegister: "Caja registradora fiscal en Malta",
      maltaCompare: "Comparar proveedores en Malta",
      whatIs: "Qué es",
      apiDocs: "Documentación de la API",
      pricing: "Precios",
      about: "Nosotros",
      industries: "Sectores",
      blog: "Blog",
      contact: "Contacto",
      privacy: "Política de privacidad",
      cookies: "Política de cookies",
      cookieSettings: "Configuración de cookies",
      imprint: "Aviso legal",
    },
    {
      paymentsFiscal: "Платежі та фіскалізація",
      payments: "Платежі",
      horeca: "HoReCa",
      cardReader: "Платіжний термінал",
      cashRegister: "Касовий апарат",
      maltaRegister: "Фіскальний касовий апарат на Мальті",
      maltaCompare: "Порівняння провайдерів на Мальті",
      whatIs: "Що це",
      apiDocs: "Документація API",
      pricing: "Ціни",
      about: "Про нас",
      industries: "Галузі",
      blog: "Блог",
      contact: "Контакти",
      privacy: "Політика конфіденційності",
      cookies: "Політика щодо файлів cookie",
      cookieSettings: "Налаштування cookie",
      imprint: "Правова інформація",
    },
    {
      paymentsFiscal: "Платежи и фискализация",
      payments: "Платежи",
      horeca: "HoReCa",
      cardReader: "Платёжный терминал",
      cashRegister: "Кассовый аппарат",
      maltaRegister: "Фискальный кассовый аппарат на Мальте",
      maltaCompare: "Сравнение провайдеров на Мальте",
      whatIs: "Что это",
      apiDocs: "Документация API",
      pricing: "Цены",
      about: "О нас",
      industries: "Отрасли",
      blog: "Блог",
      contact: "Контакты",
      privacy: "Политика конфиденциальности",
      cookies: "Политика в отношении файлов cookie",
      cookieSettings: "Настройки cookie",
      imprint: "Правовая информация",
    },
  );

  /* Names the licensed partner rather than "authorised financial partners",
     and names the right one: UK merchants are served by the FCA-authorised
     company, everyone else by the EEA one. Built here rather than kept in the
     dictionary because it depends on the active country, not just language. */
  const emi = emiPartner(country);
  /* lib/legal.ts carries the regulator in English and Spanish only; the
     Ukrainian and Russian names (genitive, after «під наглядом» / «под
     надзором») are picked here from the same partner. */
  const regulatorUk = emi.passported ? "Національного банку Болгарії" : "Financial Conduct Authority (FRN 942777)";
  const regulatorRu = emi.passported ? "Национального банка Болгарии" : "Financial Conduct Authority (FRN 942777)";
  const disclaimer = tr(
    lang,
    `Product availability may vary by country. Payment, e-money and card-acquiring services are provided by ${emi.name}, an authorised electronic-money institution regulated by ${emi.regulator}; SmartOne is a technology provider and is not itself licensed. Settlement times are subject to banking days and the agreed commercial terms.`,
    `La disponibilidad de los productos puede variar según el país. Los servicios de pago, dinero electrónico y adquirencia de tarjetas los presta ${emi.name}, entidad de dinero electrónico autorizada y supervisada por ${emi.regulatorEs}; SmartOne es un proveedor tecnológico y no está licenciado como tal. Los plazos de liquidación dependen de los días bancarios y de las condiciones comerciales acordadas.`,
    `Доступність продуктів може відрізнятися залежно від країни. Платіжні послуги, послуги з електронних грошей та еквайрингу карток надає ${emi.name}, авторизована установа електронних грошей під наглядом ${regulatorUk}; SmartOne – постачальник технологій і не має власної ліцензії. Строки зарахування коштів залежать від банківських днів і погоджених комерційних умов.`,
    `Доступность продуктов может различаться в зависимости от страны. Платёжные услуги, услуги электронных денег и эквайринга карт предоставляет ${emi.name}, авторизованная организация электронных денег под надзором ${regulatorRu}; SmartOne – поставщик технологий и не имеет собственной лицензии. Сроки зачисления средств зависят от банковских дней и согласованных коммерческих условий.`,
  );

  // Mirrors the header's Product mega-menu: Payments & Fiscal, Merchant Portal, HoReCa.
  const register = promotesRegister(country);
  const columns: { title: string; links: { href: string; label: string }[] }[] = [
    {
      title: register ? l.paymentsFiscal : l.payments,
      links: [
        { href: "/product/terminals", label: l.cardReader },
        ...(register ? [{ href: "/product/cash-register", label: l.cashRegister }] : []),
        { href: "/product/tap-to-phone", label: "Tap to Phone" },
        // Malta's landing pages – the register is live only there (promotesRegister)
        ...(register
          ? [
              { href: "/malta/fiscal-cash-register", label: l.maltaRegister },
              { href: "/malta/compare", label: l.maltaCompare },
            ]
          : []),
      ],
    },
    {
      title: "Retail",
      links: [
        { href: "/merchant-portal", label: l.whatIs },
        { href: API_DOCS_URL, label: l.apiDocs },
      ],
    },
    {
      title: l.horeca,
      links: [{ href: "/click", label: "Click" }],
    },
    {
      title: t.company,
      links: [
        { href: "/about", label: l.about },
        { href: "/industries", label: l.industries },
        ...(blog ? [{ href: "/blog", label: l.blog }] : []),
        { href: "/pricing", label: l.pricing },
        { href: "/contact", label: l.contact },
      ],
    },
  ];

  return (
    <footer className="bg-night pt-14 pb-8 text-white/65">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div>
            <Brand light />
            <p className="mt-4 max-w-70 text-[13.5px] leading-relaxed">{t.tagline}</p>
            <FooterRegion />
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h5 className="mb-3.5 font-display text-sm font-semibold text-white">{col.title}</h5>
              {col.links.map((link) =>
                link.href.startsWith("http") ? (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 py-2.5 text-[13.5px] text-white/60 transition-colors hover:text-white sm:py-1"
                  >
                    {link.label}
                    {/* these open a new tab – the arrow is the only warning */}
                    <ArrowUpRight className="size-3.5 shrink-0 opacity-70" strokeWidth={2} aria-hidden />
                  </a>
                ) : (
                  <Link
                    key={link.label}
                    href={link.href}
                    transitionTypes={link.href.startsWith("/blog") ? ["blog"] : undefined}
                    className="block py-2.5 text-[13.5px] text-white/60 transition-colors hover:text-white sm:py-1"
                  >
                    {link.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-white/12 pt-5">
          <p className="text-[12px] leading-relaxed text-white/40">{disclaimer}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 text-[12.5px]">
            {/* The operating company, its registration number and VAT number have
                to be identifiable site-wide (Malta e-Commerce Act Cap. 426,
                Companies Act Cap. 386 s.82) – the full details live on /imprint,
                which is why that link sits on every page. */}
            <span className="text-white/50">
              © {new Date().getFullYear()} {COMPANY.name} · {COMPANY.registrationNumber} · VAT {COMPANY.vat}
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/imprint" className="inline-block py-1.5 text-white/60 transition-colors hover:text-white">{l.imprint}</Link>
              <Link href="/privacy" className="inline-block py-1.5 text-white/60 transition-colors hover:text-white">{l.privacy}</Link>
              <Link href="/cookies" className="inline-block py-1.5 text-white/60 transition-colors hover:text-white">{l.cookies}</Link>
              {/* reopens the consent panel – the notice promises it "at the bottom of every page" */}
              <CookieSettingsLink className="inline-block py-1.5 text-white/60 transition-colors hover:text-white">{l.cookieSettings}</CookieSettingsLink>
              <span className="text-white/40">{region}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
