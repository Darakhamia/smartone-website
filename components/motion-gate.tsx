"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/* Marks <html data-nav> at the first client-side navigation. Entrance
   animations that belong to a fresh page load (the blog's, see globals.css)
   are written as html:not([data-nav]) …, so they play when a page is opened
   from outside but not after an in-site navigation, where the view
   transition already animates the change. A layout effect, so the mark is in
   place before the new page is first painted. */
export function MotionGate() {
  const pathname = usePathname();
  const first = useRef(pathname);
  useLayoutEffect(() => {
    if (pathname !== first.current) document.documentElement.dataset.nav = "";
  }, [pathname]);
  return null;
}
