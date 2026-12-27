"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NavGroups, type NavLists } from "./nav-groups";

/** The list of all pages beside a page of the docs, from 1024 px. It scrolls on its own. */
export function Sidebar(lists: NavLists) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const isFirst = useRef(true);

  // Brings the current page's link into view. scrollIntoView could move the page as well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the current link changes with the path
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector("[aria-current]");
    // Who scrolled the list before the script was there is about to press something in it.
    const isTaken = isFirst.current && nav !== null && nav.scrollTop > 0;
    isFirst.current = false;
    if (!nav || !link || isTaken) return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    if (top < box.top || bottom > box.bottom)
      nav.scrollTop += (top + bottom) / 2 - (box.top + box.bottom) / 2;
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Docs"
      // From the header to the window's end, so that what scrolls is cut by their edges alone. The
      // padding, and the margin that makes up for it, keep the focus rings whole.
      className="-mx-1 px-1 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] lg:sticky lg:top-(--head) lg:max-h-[calc(100dvh-var(--head))] lg:scroll-py-8 lg:overflow-y-auto lg:overscroll-contain lg:py-8"
    >
      <NavGroups {...lists} pathname={pathname} />
    </nav>
  );
}
