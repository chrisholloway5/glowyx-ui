"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Focuses it without scrolling, also where it takes no focus by itself. Says whether it worked. */
function focus(element: HTMLElement): boolean {
  if (element.tabIndex < 0 && !element.hasAttribute("tabindex")) element.tabIndex = -1;
  element.focus({ preventScroll: true });
  return document.activeElement === element;
}

function targetOf(hash: string): HTMLElement | null {
  try {
    return document.getElementById(decodeURIComponent(hash.replace(/^#/, "")));
  } catch {
    // An address may hold a "%" that stands for nothing.
    return null;
  }
}

/**
 * Moves the focus into the page: to what the hash names, or to the start of its content. For whoever
 * leads to a page from something that closes behind the visitor, such as the menu or the search.
 */
export function focusPage(hash: string): void {
  const target = (hash && targetOf(hash)) || document.getElementById("content");
  if (target) focus(target);
}

/** A click, as far as it tells the keyboard from a pointer: Enter and Space give it the `detail` 0. */
export type Press = Pick<UIEvent, "detail">;

/**
 * For a button that goes with its press, such as "Show all": from the keyboard the focus moves to the
 * field of the list, and Tab goes on from there. A finger or a mouse leaves it, or a phone would bring
 * up its keys.
 */
export function focusFilter({ detail }: Press): void {
  if (detail > 0) return;
  document.querySelector<HTMLInputElement>('main input[type="search"]')?.focus();
}

/** After Back: the link that led away, in the content or else in the sidebar. */
function focusLinkTo(address: string): void {
  const links = ["main a[href]", "aside a[href]"].flatMap((links) => [
    ...document.querySelectorAll<HTMLAnchorElement>(links),
  ]);
  for (const link of links) {
    // One in a part that is hidden doesn't take the focus.
    if (link.pathname === address && focus(link)) return;
  }
  focusPage("");
}

/**
 * Takes the focus along to the next page, so that reading and Tab go on in its content. Going back
 * returns it to the link that led away. It never scrolls: Next.js and the browser have done that.
 */
export function FocusOnNavigate() {
  const pathname = usePathname();
  const shown = useRef(pathname);
  /** `location.pathname` of the page on show, which has the base path in it. */
  const address = useRef("");
  const wentBack = useRef(false);

  useEffect(() => {
    address.current = location.pathname;
    // It also comes for a link to a section of the same page: that isn't the way back.
    const onPop = () => {
      wentBack.current = location.pathname !== address.current;
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (shown.current === pathname) return;
    const left = address.current;
    const back = wentBack.current;
    shown.current = pathname;
    address.current = location.pathname;
    wentBack.current = false;
    if (back) focusLinkTo(left);
    else focusPage(location.hash);
  }, [pathname]);

  return null;
}
