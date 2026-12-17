"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCountry } from "@/components/country/country-context";
import { Flag } from "@/components/country/flag";
import { LANG_NAMES, marketForPath, type Lang } from "@/lib/countries";

/* Short codes for the header button. Ukrainian is "UA", as Ukrainian sites
   write it – "UK" would read as the United Kingdom, which is one of our
   countries. */
const CODE: Record<Lang, string> = { en: "EN", es: "ES", uk: "UA", ru: "RU" };

const L = {
  en: { language: "Language", country: "Country", change: "Change", label: "Language and country" },
  es: { language: "Idioma", country: "País", change: "Cambiar", label: "Idioma y país" },
  uk: { language: "Мова", country: "Країна", change: "Змінити", label: "Мова та країна" },
  ru: { language: "Язык", country: "Страна", change: "Изменить", label: "Язык и страна" },
} satisfies Record<Lang, Record<string, string>>;

/* Language and country control at the top right of the header (team chat,
   17.12.2026: "as on most sites"). The button shows the country's flag and
   the language; the panel lists the country's languages – Spain has four,
   the rest English only – and links to the country picker. The footer keeps
   its own copy of the same control. */
export function LangSwitcher() {
  const { country, lang, setLang } = useCountry();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const t = L[lang];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  /* The picker comes back to this page – except from a market page
     (/malta/*), which shows its own country whatever is chosen. */
  const back = !marketForPath(pathname) && pathname && pathname !== "/" ? `?from=${encodeURIComponent(pathname)}` : "";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${t.label}: ${country.name}, ${LANG_NAMES[lang]}`}
        className="flex h-10 items-center gap-2 rounded-full border border-line-2 bg-white px-3 text-[13.5px] font-semibold text-ink-2 transition-colors hover:border-ink-3/40 hover:text-ink"
      >
        <Flag code={country.code} className="h-3.5 w-5" />
        <span>{CODE[lang]}</span>
        <svg viewBox="0 0 16 16" className={`size-3.5 stroke-ink-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>

      {open && (
        /* the site's fade-up, sped up: at its usual 0.8s the page shows
           through the panel for a moment */
        <div
          style={{ animationDuration: "0.22s" }}
          className="anim-fade-up absolute top-full right-0 z-50 mt-2 w-60 rounded-2xl border border-line bg-white p-2 shadow-[0_24px_48px_-20px_rgba(29,29,31,0.35)]"
        >
          {country.languages.length > 1 && (
            <>
              <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-3 uppercase">{t.language}</p>
              <ul>
                {country.languages.map((l) => {
                  const active = l === lang;
                  return (
                    <li key={l}>
                      <button
                        type="button"
                        lang={l}
                        aria-pressed={active}
                        onClick={() => {
                          setOpen(false);
                          if (!active) setLang(l);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[14px] transition-colors hover:bg-bg-2 ${
                          active ? "font-semibold text-brand" : "font-medium text-ink-2"
                        }`}
                      >
                        {LANG_NAMES[l]}
                        {active && (
                          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="m3.5 8.5 3 3 6-7" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mx-2.5 my-1.5 border-t border-line" />
            </>
          )}
          <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-3 uppercase">{t.country}</p>
          <Link
            href={`/welcome${back}`}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium text-ink-2 transition-colors hover:bg-bg-2"
          >
            <Flag code={country.code} className="h-3.5 w-5" />
            <span className="min-w-0 flex-1 truncate">{country.name}</span>
            <span className="text-[12.5px] font-semibold text-brand">{t.change}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
