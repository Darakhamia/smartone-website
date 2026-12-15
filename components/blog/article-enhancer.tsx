"use client";

import { useEffect, useId, useRef } from "react";
import { CallbackForm } from "@/components/lead/callback-form";
import { Modal } from "@/components/modal";

/* The behaviour of an article page, which the article HTML itself can't carry
   (React doesn't run scripts in it, and the CSP wants none inline). It is the
   script at the end of Nadya's template, rewritten against the page:
   - every "Talk to us" in the text (data-talk) opens the call-back form, like
     every other "Talk to us" on the site; without JS it is a link to /contact;
   - the A9 calculator (#calc);
   - the "Copy text" buttons of the message templates;
   - the side table of contents follows the section being read. */
export function ArticleEnhancer({ lang }: { lang: "en" | "es" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const es = lang === "es";

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".so-article");
    if (!root) return;
    const cleanup: Array<() => void> = [];

    const onClick = (e: MouseEvent) => {
      const talk = (e.target as Element | null)?.closest?.("[data-talk]");
      if (talk) {
        e.preventDefault();
        dialog.current?.showModal();
        return;
      }
      const copy = (e.target as Element | null)?.closest?.<HTMLButtonElement>("button.copy[data-for]");
      if (copy) {
        const text = document.getElementById(copy.dataset.for ?? "")?.innerText ?? "";
        navigator.clipboard?.writeText(text).then(() => {
          copy.textContent = es ? "Copiado" : "Copied";
          setTimeout(() => (copy.textContent = es ? "Copiar texto" : "Copy text"), 1600);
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
      const eur = (x: number) => "€" + Math.round(x).toLocaleString("en-GB");
      const update = () => {
        const [v, t, p, f, m] = ["v", "t", "p", "f", "m"].map(num);
        const payments = t > 0 ? v / t : 0;
        const month = (v * p) / 100 + payments * f + m;
        const yr = root.querySelector("#yr");
        const eff = root.querySelector("#eff");
        if (yr) yr.textContent = eur(month * 12);
        if (eff) eff.textContent = v > 0 ? ((month / v) * 100).toFixed(2) + "%" : "—";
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

    return () => cleanup.forEach((f) => f());
  }, [es]);

  return (
    <Modal ref={dialog} titleId={titleId}>
      <h2 id={titleId} className="h-display pr-10 text-[26px] leading-tight sm:text-[28px]">
        {es ? "Habla con nosotros" : "Talk to us"}
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
        {es ? "Déjanos tu nombre y tu teléfono y te llamamos." : "Leave your name and number and we'll call you."}
      </p>
      <CallbackForm source="talk_to_us" />
    </Modal>
  );
}
