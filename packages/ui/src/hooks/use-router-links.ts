"use client";

import { type RefObject, useEffect } from "react";
import { followedLink, linkClick } from "../lib/link-click.js";
import { useStableCallback } from "./use-stable-callback.js";

/** What the hook needs of a router: Next.js's `useRouter()` fits as it is. */
export interface LinkRouter {
  /** Goes to an address of the app, such as "/about?tab=team#contact". */
  push(to: string): void;
  /** Gets a page ready that somebody is about to open. */
  prefetch?(to: string): void;
}

export interface UseRouterLinksOptions {
  /**
   * The path that the app stands under, such as "/shop". Links that lead out of it are the browser's, and
   * the router gets its addresses without it.
   */
  base?: string | undefined;
  /** The element whose links go to the router. Default: those of the whole page. */
  within?: RefObject<Element | null> | undefined;
  /** `true` leaves an address to the browser, such as that of another app on the same host. */
  skip?: ((to: string) => boolean) | undefined;
}

/** So long a pointer rests on a link before its page is fetched, in ms. Less is somebody who passes by. */
const REST = 65;

/** A path that ends like a file has no page in a router: "/prices.pdf", "/feed.xml". */
const FILE = /\.[a-z][a-z\d]{1,4}$/i;

/** The same page has a slash at its end on some hosts, and none in the links of the page. */
const withoutSlash = (to: string) => to.replace(/\/(?=\?|$)/, "");

/** Whether people have asked their browser to load as little as it can. */
const savesData = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

/**
 * Hands the plain links of a page to the app's router, so that the next page opens without a new load. A
 * link stays an ordinary `<a href>`, whoever wrote it: a server component, a text from Markdown, a copied
 * section. Before the script has loaded, and without one, the browser follows it.
 */
export function useRouterLinks(router: LinkRouter, options: UseRouterLinksOptions = {}): void {
  const { base = "", within } = options;
  const push = useStableCallback((to: string) => router.push(to));
  const prefetch = useStableCallback((to: string) => router.prefetch?.(to));
  const skip = useStableCallback(options.skip);

  useEffect(() => {
    const root = base.replace(/(?<!\/)\/+$/, "");
    const routedPath = ({ pathname, search }: URL | Location) =>
      (pathname.slice(root.length) || "/") + search;
    /** The address as the router knows it, if the page is one of the app's. */
    const routed = (found: ReturnType<typeof followedLink>): string | undefined => {
      if (!found) return;
      const { link, url } = found;
      const { pathname: path } = url;
      if (url.origin !== location.origin || FILE.test(path)) return;
      if (root && path !== root && !path.startsWith(`${root}/`)) return;
      if (within && !within.current?.contains(link)) return;
      // A frame around this page is another page's business.
      if (/^_(top|parent)$/i.test(link.getAttribute("target") ?? "")) return;
      if (/(^|\s)external(\s|$)/i.test(link.getAttribute("rel") ?? "")) return;
      const to = routedPath(url) + url.hash;
      return skip(to) ? undefined : to;
    };

    const onClick = (event: MouseEvent) => {
      const to = routed(linkClick(event));
      if (to === undefined) return;
      event.preventDefault();
      // The page that is open, as from its own footer. A browser would load it anew and show its top, while a
      // router has nothing to do, and the press would seem to be lost.
      const isOpen = withoutSlash(to) === withoutSlash(routedPath(location));
      push(to);
      if (isOpen) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };

    const fetched = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onAim = (event: Event) => {
      clearTimeout(timer);
      const isPressed = event.type === "pointerdown";
      if (savesData() && !isPressed) return;
      const page = routed(followedLink(event))?.split("#")[0];
      if (page === undefined || fetched.has(page)) return;
      const get = () => {
        fetched.add(page);
        prefetch(page);
      };
      if (isPressed) get();
      else timer = setTimeout(get, REST);
    };

    // On the window and on its way up: after the app's own handlers, wherever they listen. Whoever has
    // called preventDefault by then has done something else with the click.
    const aims = ["pointerover", "pointerdown", "focusin"] as const;
    window.addEventListener("click", onClick);
    for (const aim of aims) window.addEventListener(aim, onAim, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("click", onClick);
      for (const aim of aims) window.removeEventListener(aim, onAim);
    };
  }, [base, within, push, prefetch, skip]);
}
