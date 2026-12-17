"use client";

import { useLinkStatus } from "next/link";

/* Inside a blog card's link: a soft veil over the cover while the article is
   on its way, so a click shows at once even before the page arrives. Held
   back 120ms, so a fast navigation never flashes it. */
export function PendingVeil() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 rounded-2xl bg-white/45 transition-opacity duration-300 ${
        pending ? "animate-pulse opacity-100 delay-[120ms]" : "opacity-0"
      }`}
    />
  );
}
