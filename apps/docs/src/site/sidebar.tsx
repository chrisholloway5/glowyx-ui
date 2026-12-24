"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NavGroups, type NavLists } from "./nav-groups";

/** The list of all pages beside a page of the docs, from 1024 px. It scrolls on its own. */
export function Sidebar(lists: NavLists) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Brings the current page's link into view. scrollIntoView could move the page as well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the current link changes with the path
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector("[aria-current=page]");
    if (!nav || !link) return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = link.getBoundingClientRect();
    if (top < box.top || bottom > box.bottom)
      nav.scrollTop += (top + bottom) / 2 - (box.top + box.bottom) / 2;
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Docs"
      // The padding, and the margin that makes up for it, keep the focus rings whole.
      className="-m-1 p-1 [scrollbar-color:var(--input)_transparent] [scrollbar-width:thin] lg:sticky lg:top-[calc(var(--head)+1.75rem)] lg:max-h-[calc(100dvh-var(--head)-2.25rem)] lg:scroll-py-1 lg:overflow-y-auto lg:overscroll-contain"
    >
      <NavGroups {...lists} pathname={pathname} />
    </nav>
  );
}
