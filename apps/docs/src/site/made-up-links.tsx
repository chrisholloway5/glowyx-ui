"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";

/**
 * Whether a click on a link would take somebody from what they are looking at: to a page of an app
 * that isn't there, such as "/orders", or with "#" to the top of the page.
 */
function leadsNowhere(link: HTMLAnchorElement): boolean {
  const written = link.getAttribute("href") ?? "";
  if (written === "#") return true;
  // A whole address is meant, also one of this site: the example of useLeaveGuard is about leaving.
  if (/^[a-z]+:/i.test(written)) return false;
  const { origin, pathname, search } = new URL(link.href, location.href);
  if (origin !== location.origin) return false;
  return pathname !== location.pathname || search !== location.search;
}

function holdBack(event: MouseEvent) {
  const link = event.target instanceof Element && event.target.closest("a[href]");
  if (link instanceof HTMLAnchorElement && leadsNowhere(link)) event.preventDefault();
}

/**
 * The box of an example or a template. A menu needs links to be shown, and theirs lead to pages that
 * nobody has made, so a click on one does nothing. A link with a whole address works, and so does one
 * to a place on the page. scripts/docs/made-up-links.ts lets the build pass their addresses.
 */
export function MadeUpLinks({
  as: Box = "div",
  ...props
}: ComponentPropsWithoutRef<"div"> & { as?: "div" | "main" }) {
  // The middle button opens a tab, which is a click of another kind.
  return <Box {...props} onClick={holdBack} onAuxClick={holdBack} />;
}
