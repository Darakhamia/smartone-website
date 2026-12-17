"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

export type TopicChip = { key: string | null; href: string; name: string; lang?: string };

/* The topic the chips showed last, across pages: each topic is its own page,
   so the chips are a new component after every switch. The new one starts its
   pill where the old one had it and slides it over. */
let lastActive: string | null | undefined;

/* The topic links above the blog grid (team chat, 17.12.2026: switching
   topics felt "wooden"). One dark pill sits under the current topic and
   slides to the next one when the page changes. The slide runs on the new
   page, so it plays inside the view transition as well as without one.
   Without JS the current topic's own link is dark, and nothing changes when
   the pill takes over. The topic pages are prefetched in full – four small
   list pages – so a switch doesn't wait for the server. */
export function TopicChips({ label, chips, active }: { label: string; chips: TopicChip[]; active: string | null }) {
  const list = useRef<HTMLUListElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  /* The topic the pill is on, which the labels' colours follow: the last
     page's topic first, then this page's once the pill sets off. */
  const [shown, setShown] = useState<string | null>(() =>
    lastActive !== undefined && chips.some((c) => c.key === lastActive) ? lastActive : active,
  );

  useLayoutEffect(() => {
    const ul = list.current;
    const p = pill.current;
    if (!ul || !p) return;
    const chip = (key: string | null) => ul.querySelector<HTMLElement>(`[data-chip="${key ?? ""}"]`);
    const box = (a: HTMLElement) => `${a.offsetLeft} ${a.offsetTop} ${a.offsetWidth} ${a.offsetHeight}`;
    let placed = "";
    const place = (a: HTMLElement, animate: boolean) => {
      placed = box(a);
      if (!animate) p.style.transition = "none";
      p.style.width = `${a.offsetWidth}px`;
      p.style.height = `${a.offsetHeight}px`;
      p.style.translate = `${a.offsetLeft}px ${a.offsetTop}px`;
      if (!animate) {
        void p.offsetWidth; // apply the jump before the transition comes back
        p.style.transition = "";
      }
    };

    const to = chip(active);
    if (!to) return;
    const from = shown !== active ? chip(shown) : null;
    lastActive = active;
    place(from ?? to, false);
    ul.dataset.pill = "";
    let raf = 0;
    if (from)
      raf = requestAnimationFrame(() => {
        place(to, true);
        setShown(active);
      });

    /* A wrap to a new line (narrow screen) or another language's labels
       move or resize the chips. The observer also reports once as soon as it
       starts, which must not cut the slide short – so the pill only follows
       when the chip it is on has really moved. */
    const ro = new ResizeObserver(() => {
      const on = chip(active);
      if (!on || box(on) === placed || p.getAnimations().length) return;
      cancelAnimationFrame(raf);
      place(on, false);
    });
    ro.observe(ul);
    ul.querySelectorAll("[data-chip]").forEach((a) => ro.observe(a));
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // `shown` is read once, for where the pill starts; following its change
    // would start the slide over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <nav aria-label={label} className="mt-8">
      {/* isolate: the pill (z-0) paints over the chips' own backgrounds and
          under their labels (z-10) */}
      <ul ref={list} className="group/chips relative isolate flex flex-wrap gap-2">
        <span
          ref={pill}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-0 hidden rounded-full bg-ink transition-[translate,width,height] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[pill]/chips:block motion-reduce:transition-none"
        />
        {chips.map((c) => {
          const on = c.key === shown;
          return (
            <li key={c.key ?? "all"} lang={c.lang}>
              <Link
                href={c.href}
                prefetch
                transitionTypes={["blog"]}
                data-chip={c.key ?? ""}
                aria-current={c.key === active ? "page" : undefined}
                className={`inline-block rounded-full px-4 py-2 text-[14px] font-medium transition-[color,background-color,scale] duration-300 active:scale-[0.96] ${
                  on
                    ? "bg-ink text-white group-data-[pill]/chips:bg-transparent"
                    : "bg-bg-2 text-ink-2 hover:bg-brand-tint hover:text-brand"
                }`}
              >
                <span className="relative z-10">{c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
