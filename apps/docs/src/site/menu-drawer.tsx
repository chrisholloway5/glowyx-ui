"use client";

import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "glowyx-ui";
import { type MouseEvent, useEffect, useRef } from "react";
import { GITHUB_URL, WIKI_URL } from "../content/site.ts";
import { doors, guides, nav } from "../generated/nav";
import { focusPage } from "./focus-on-navigate";
import { NavGroups } from "./nav-groups";
import { SiteLink } from "./site-link";
import { ThemeToggle } from "./theme-toggle";
import { YourTheme } from "./your-theme";

export interface MenuDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pathname: string;
}

/** Whether a click follows a link here, and not into another tab. */
function follows(event: MouseEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  return (event.target as Element).closest("a") !== null;
}

/** The menu of a small window: what the sidebar has, and what the header has no room for. */
export function MenuDrawer({ open, onOpenChange, pathname }: MenuDrawerProps) {
  const popup = useRef<HTMLDivElement>(null);
  /** Set when a page was chosen: the focus then goes there and not back to the button. */
  const chosen = useRef(false);
  const rtl =
    typeof document !== "undefined" &&
    getComputedStyle(document.documentElement).direction === "rtl";

  // On opening and not on closing, because where the focus goes is asked for after that.
  useEffect(() => {
    if (open) chosen.current = false;
  }, [open]);

  function choose(event: MouseEvent) {
    if (!follows(event)) return;
    chosen.current = true;
    onOpenChange(false);
  }

  return (
    <Drawer
      side={rtl ? "left" : "right"}
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(now) => {
        if (!now && chosen.current) focusPage(location.hash);
      }}
    >
      <DrawerContent
        ref={popup}
        closeLabel="Close menu"
        // The page you are on, which this also brings into view.
        initialFocus={() => {
          const current = popup.current?.querySelector<HTMLElement>("[aria-current]");
          current?.scrollIntoView({ block: "center" });
          return current ?? true;
        }}
        className="[&_[data-slot=drawer-inner]:has([data-words])]:scroll-pt-28 [&_[data-slot=drawer-inner]]:isolate [&_[data-slot=drawer-inner]]:scroll-pt-16"
        finalFocus={() => !chosen.current}
      >
        {/* It stays, or what scrolls would run under the close button. */}
        <DrawerHeader className="sticky -top-6 z-1 -mx-6 -mt-6 bg-popover px-6 pt-6 pb-2">
          <DrawerTitle>Menu</DrawerTitle>
          {/* Up here, because the list below opens at the page you are on. */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: hears of the link inside, which takes the keys */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: Enter on a link is a click */}
          <div className="contents sm:hidden" onClick={choose}>
            <YourTheme className="max-w-full self-start [&_button_[data-words]]:not-sr-only" />
          </div>
        </DrawerHeader>
        <nav aria-label="Docs" className="-mx-3">
          {/* Opened later on another page, it starts with that page's group. */}
          <NavGroups
            key={pathname}
            guides={guides}
            doors={doors}
            categories={nav}
            pathname={pathname}
            onClick={choose}
          />
        </nav>
        <div className="mt-auto flex items-center justify-between gap-4 border-border border-t pt-4">
          <div className="flex gap-6">
            <SiteLink
              href="/docs/pricing/"
              onClick={choose}
              className="rounded-md py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              Prices
            </SiteLink>
            <a
              href={WIKI_URL}
              className="rounded-md py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              Wiki
            </a>
            <a
              href={GITHUB_URL}
              className="rounded-md py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              GitHub
            </a>
          </div>
          <div className="sm:hidden">
            <ThemeToggle />
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
