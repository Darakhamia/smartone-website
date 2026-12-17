"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";
import { CallbackForm } from "@/components/lead/callback-form";
import { Modal } from "@/components/modal";
import type { Lang } from "@/lib/countries";
import { tr } from "@/lib/dictionaries";

/* The behaviour of an article page, which the article HTML itself can't carry
   (React doesn't run scripts in it, and the CSP wants none inline). It is the
   script at the end of Nadya's template, rewritten against the page:
   - every "Talk to us" in the text (data-talk) opens the call-back form, like
     every other "Talk to us" on the site; without JS it is a link to /contact;
   - the A9 calculator (#calc);
   - the "Copy text" buttons of the message templates;
   - the side table of contents follows the section being read.
   And the motion (team chat, 17.12.2026: the article felt "wooden"):
   - links to other blog pages in the text (breadcrumbs, related reading)
     navigate in place with the "blog" view transition instead of reloading;
   - jumps to a section (contents, "see prices") scroll there smoothly;
   - a thin bar under the header shows how far into the article you are;
   - blocks below the fold rise in as they come into view. */
export function ArticleEnhancer({ lang }: { lang: Lang }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const router = useRouter();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".so-article");
    if (!root) return;
    const cleanup: Array<() => void> = [];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onClick = (e: MouseEvent) => {
      const talk = (e.target as Element | null)?.closest?.("[data-talk]");
      if (talk) {
        e.preventDefault();
        dialog.current?.showModal();
        return;
      }
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !a.target) {
        const href = a.getAttribute("href") ?? "";
        // a section of this article: scroll there instead of jumping
        if (href.startsWith("#")) {
          const to = document.getElementById(decodeURIComponent(href.slice(1)));
          if (to) {
            e.preventDefault();
            to.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
            history.replaceState(history.state, "", href);
          }
          return;
        }
        // another blog page: in place, with the blog's view transition
        const url = new URL(a.href, location.href);
        if (url.origin === location.origin && /^\/blog(\/|$)/.test(url.pathname) && url.pathname !== location.pathname) {
          e.preventDefault();
          a.classList.add("is-pending");
          router.push(url.pathname + url.search + url.hash, { transitionTypes: ["blog"] });
          return;
        }
      }
      const copy = (e.target as Element | null)?.closest?.<HTMLButtonElement>("button.copy[data-for]");
      if (copy) {
        const text = document.getElementById(copy.dataset.for ?? "")?.innerText ?? "";
        navigator.clipboard?.writeText(text).then(() => {
          copy.textContent = tr(lang, "Copied", "Copiado", "Скопійовано", "Скопировано");
          setTimeout(() => (copy.textContent = tr(lang, "Copy text", "Copiar texto", "Копіювати текст", "Копировать текст")), 1600);
        });
      }
    };
    root.addEventListener("click", onClick);
    cleanup.push(() => root.removeEventListener("click", onClick));

    const calc = root.querySelector("#calc");
    if (calc) {
      const num = (id: string) => {
        const n = parseFloat((root.querySelector<HTMLInputElement>(`#${id}`)?.value ?? "").replace(",", "."));
        return isFinite(n) && n >= 0 ? n : 0;
      };
      // "€960" / "960 €", "2.67%" / "2,67 %" – as the article's language writes them
      const locale = { en: "en-GB", es: "es-ES", uk: "uk-UA", ru: "ru-RU" }[lang];
      const eur = (x: number) =>
        new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(x);
      const pct = (x: number) => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
      const update = () => {
        const [v, t, p, f, m] = ["v", "t", "p", "f", "m"].map(num);
        const payments = t > 0 ? v / t : 0;
        const month = (v * p) / 100 + payments * f + m;
        const yr = root.querySelector("#yr");
        const eff = root.querySelector("#eff");
        if (yr) yr.textContent = eur(month * 12);
        if (eff) eff.textContent = v > 0 ? pct(month / v) : "—";
      };
      calc.addEventListener("input", update);
      cleanup.push(() => calc.removeEventListener("input", update));
      update();
    }

    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>(".toc a[href^='#']"));
    if (links.length && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            for (const a of links) a.classList.toggle("on", a.getAttribute("href") === `#${en.target.id}`);
          }
        },
        { rootMargin: "0px 0px -70% 0px" },
      );
      for (const a of links) {
        const el = document.getElementById(a.getAttribute("href")!.slice(1));
        if (el) io.observe(el);
      }
      cleanup.push(() => io.disconnect());
    }

    // the reading bar: how far the article text has been read
    const text = root.querySelector<HTMLElement>("article");
    if (text && bar.current) {
      const b = bar.current;
      let raf = 0;
      const draw = () => {
        raf = 0;
        const r = text.getBoundingClientRect();
        const done = (innerHeight * 0.5 - r.top) / Math.max(1, r.height);
        b.style.transform = `scaleX(${Math.min(1, Math.max(0, done))})`;
      };
      const onScroll = () => {
        if (!raf) raf = requestAnimationFrame(draw);
      };
      draw();
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", onScroll);
      cleanup.push(() => {
        cancelAnimationFrame(raf);
        removeEventListener("scroll", onScroll);
        removeEventListener("resize", onScroll);
      });
    }

    /* Blocks below the fold rise in as they arrive (.rv in article.css).
       Only what is out of sight when the page opens is hidden, so nothing on
       screen ever blinks out; without JS, nothing is hidden at all. */
    if (!still && "IntersectionObserver" in window) {
      const blocks = Array.from(root.querySelectorAll<HTMLElement>("article > *, .related .wrap > *")).filter(
        (el) => el.getBoundingClientRect().top > innerHeight,
      );
      const io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        },
        { rootMargin: "0px 0px -6% 0px" },
      );
      for (const el of blocks) {
        el.classList.add("rv");
        io.observe(el);
      }
      cleanup.push(() => io.disconnect());
    }

    return () => cleanup.forEach((f) => f());
  }, [lang, router]);

  return (
    <div lang={lang}>
      <div
        ref={bar}
        aria-hidden
        style={{ transform: "scaleX(0)" }}
        className="pointer-events-none fixed inset-x-0 top-16 z-30 h-[3px] origin-left bg-gradient-to-r from-brand via-[#7b3ce8] to-[#a86cf5]"
      />
      <Modal ref={dialog} titleId={titleId}>
        <h2 id={titleId} className="h-display pr-10 text-[26px] leading-tight sm:text-[28px]">
          {tr(lang, "Talk to us", "Habla con nosotros", "Зв’яжіться з нами", "Свяжитесь с нами")}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          {tr(
            lang,
            "Leave your name and number and we'll call you.",
            "Déjanos tu nombre y tu teléfono y te llamamos.",
            "Залиште ім’я та номер телефону, і ми вам зателефонуємо.",
            "Оставьте имя и номер телефона, и мы вам перезвоним.",
          )}
        </p>
        <CallbackForm source="talk_to_us" />
      </Modal>
    </div>
  );
}
