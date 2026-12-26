"use client";

import { usePathname } from "next/navigation";
import { SiteHeaderMenus } from "@/components/site-header-menus/site-header-menus";
import { addressOf, pages } from "@/content/site";

/** The header of every page. It marks the link of the page that is open. */
export function SiteHeader() {
  return <SiteHeaderMenus path={addressOf(usePathname())} home={pages.home.href} />;
}
