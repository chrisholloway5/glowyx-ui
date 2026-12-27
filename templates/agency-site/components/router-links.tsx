"use client";

import { useRouterLinks } from "glowyx-ui";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * Opens the site's own links without loading the page anew. They stay plain links, for a page without scripts.
 *
 * No page is fetched ahead: Next.js 16.5 draws nothing where a page should be if its prefetch breaks off after
 * the click, as it does on a weak connection. Hand over the whole router once that is mended there.
 *
 * So a page may take a moment to come. A line at the top of the window says that it is on its way, but only
 * after a third of a second: most are there sooner, and a flash would make them feel slower.
 */
export function RouterLinks() {
  const { push } = useRouter();
  const [isComing, start] = useTransition();
  useRouterLinks(
    { push: (to) => start(() => push(to)) },
    { base: process.env.NEXT_PUBLIC_BASE_PATH },
  );
  if (!isComing) return null;
  return (
    <div
      data-page-coming=""
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-100 h-1 origin-left scale-x-90 bg-primary transition-[scale,opacity] delay-300 duration-[8s,150ms] ease-out starting:scale-x-0 starting:opacity-0 motion-reduce:scale-x-100 motion-reduce:transition-opacity rtl:origin-right forced-colors:bg-[Highlight]"
    />
  );
}
