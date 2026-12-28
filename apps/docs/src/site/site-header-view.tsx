"use client";

import type { ReactNode } from "react";
import { GITHUB_URL } from "../content/site.ts";
import { HeadHeight } from "./head-height";
import { MainNav } from "./main-nav";
import { Menu } from "./menu";
import type { MainLink } from "./nav";
import { SearchButton } from "./search/search-button";
import { SiteLink } from "./site-link";
import { ThemeToggle } from "./theme-toggle";
import { YourTheme } from "./your-theme";

export interface SiteHeaderViewProps {
  links: readonly MainLink[];
  /** One control of the page's own, before the switches: 40 px wide below 1280 px. */
  tools?: ReactNode;
}

/**
 * What SiteHeader draws. It is a client file for its weight alone: the data of a page then names it, and doesn't
 * repeat its elements and classes.
 */
export function SiteHeaderView({ links, tools }: SiteHeaderViewProps) {
  return (
    <header className="@container sticky top-0 z-20 border-border border-b bg-background/85 backdrop-blur [@media(max-height:26rem)]:static [@media(max-width:17rem)]:static">
      <HeadHeight />
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-2 px-(--gutter) py-1 lg:gap-x-6">
        <SiteLink
          href="/"
          className="whitespace-nowrap rounded-md font-extrabold font-stretch-expanded text-lg tracking-tight focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring max-[22rem]:text-base"
        >
          Glowyx UI
        </SiteLink>
        <MainNav links={links} />
        <div className="ms-auto flex flex-wrap items-center gap-1 print:hidden">
          {/* Its dot and its sign alone where the words would break the line. */}
          <YourTheme
            className={`max-sm:hidden sm:max-md:[&_[data-words]]:sr-only ${tools ? "md:[&_[data-words]]:sr-only" : "lg:max-xl:[&_[data-words]]:sr-only xl:[&_a_[data-words]]:max-w-24"}`}
          />
          <SearchButton />
          {tools}
          {/* Below 640 px the menu has them. */}
          <div data-needs-script="" className="max-sm:hidden">
            <ThemeToggle />
          </div>
          {/* Below 1280 px these give way, as far as they must (the menu has them), to a control of the page's own and to
              a theme of the visitor's. */}
          <SiteLink
            href="/docs/pricing/"
            className={`rounded-md px-2 py-2.5 text-muted-foreground text-sm focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring ${tools ? "max-xl:hidden" : "max-lg:hidden max-xl:in-[header:has([data-words])]:hidden"}`}
          >
            Prices
          </SiteLink>
          <a
            href={GITHUB_URL}
            className={`rounded-md px-2 py-2.5 text-muted-foreground text-sm focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring max-lg:hidden ${tools ? "max-xl:in-[header:has([data-words])]:hidden" : ""}`}
          >
            GitHub
          </a>
          <Menu />
        </div>
      </div>
    </header>
  );
}
