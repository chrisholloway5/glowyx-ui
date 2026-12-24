import type { ComponentType, ReactNode } from "react";
import { GITHUB_URL } from "../content/site.ts";
import { HeadHeight } from "./head-height";
import { SiteLink } from "./site-link";
import { ThemeToggle } from "./theme-toggle";

/** What stands in for the header's link to the theme maker. The front page's takes its colour along. */
export type ThemeLinkType = ComponentType<{ className?: string; children: ReactNode }>;

const link =
  "rounded-md p-2 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring sm:px-3";

/**
 * The header of every page. Each page draws it, or its layout does, so that a page can hand it a
 * control of its own. It stays at the top but in a window so low or so narrow that it would cover a
 * third of it.
 */
export function SiteHeader({
  tools,
}: {
  /** One control of the page's own, before the switches: 40 px wide below 768 px. */
  tools?: ReactNode;
  ThemeLink?: ThemeLinkType;
}) {
  return (
    <header className="sticky top-0 z-20 border-border border-b bg-background/85 backdrop-blur [@media(max-height:26rem)]:static [@media(max-width:17rem)]:static">
      <HeadHeight />
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-3 px-4 sm:gap-x-6 sm:px-6">
        <SiteLink
          href="/"
          className="whitespace-nowrap rounded-md font-extrabold font-stretch-expanded text-lg tracking-tight focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring max-[22rem]:text-base"
        >
          Glowyx UI
        </SiteLink>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm print:hidden">
          <SiteLink href="/docs/getting-started/" className={link}>
            Docs
          </SiteLink>
          {/* The narrowest phones have no room for it beside the two switches. */}
          <a href={GITHUB_URL} className={`${link} max-[22rem]:hidden`}>
            GitHub
          </a>
        </nav>
        <div className="ms-auto flex items-center gap-1 print:hidden">
          {tools}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
