"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/** What the guard needs of a router: Next.js's `useRouter()` fits as it is. */
export interface LeaveRouter {
  push(to: string): void;
  /**
   * For a router that can hold a navigation back. It calls `ask` before each one, with the address and,
   * if it has one, its own way to go on later, such as for a step back. `true` means: not now. It
   * returns a function that ends this.
   */
  block?(ask: (to: string, goOn?: () => void) => boolean): () => void;
}

export interface UseLeaveGuardOptions {
  /** Holds clicks on links that would leave the page in this tab. Default `true`. */
  links?: boolean | undefined;
  /** Lets the browser ask before the tab is closed or loaded again. Default `true`. */
  unload?: boolean | undefined;
  /** Addresses at which the work is kept, such as the next step of the same form: `true` lets one through. */
  allow?: ((to: string) => boolean) | undefined;
  /** Called once for each attempt that is held. */
  onAttempt?: ((to: string) => void) | undefined;
  /** The app's router. Next.js needs it for links that are gone by then, such as in a menu. */
  router?: LeaveRouter | undefined;
}

export interface UseLeaveGuardReturn {
  /**
   * Where somebody tries to go, while it is held: ask them now. `null` otherwise. A path within this
   * site, the whole address of another one.
   */
  blocked: { to: string } | null;
  /** Goes where they wanted to. */
  proceed: () => void;
  /** Forgets about it. */
  stay: () => void;
}

interface Held {
  to: string;
  go: () => void;
}

/** So long after `proceed` nothing is held, in ms: a router or the browser may take a moment to leave. */
const GRACE = 1000;

const pathOf = (url: URL) =>
  url.origin === location.origin ? url.pathname + url.search + url.hash : url.href;

/** Where a click goes, if it leaves this page in this tab. */
function leavesFor(event: MouseEvent): { link: HTMLElement; to: string } | undefined {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  // The path, since from here a link in a shadow root can't be seen.
  const link = event
    .composedPath()
    .find((node) => node instanceof Element && node.matches("a[href],area[href]")) as
    | HTMLElement
    | undefined;
  // In an editor a click only sets the cursor.
  if (!link || link.isContentEditable || link.hasAttribute("download")) return;
  if (!/^(_self|_top|_parent)?$/i.test(link.getAttribute("target") ?? "")) return;
  let url: URL;
  try {
    url = new URL(link.getAttribute("href") ?? "", link.baseURI);
  } catch {
    return;
  }
  if (!/^https?:$/.test(url.protocol)) return;
  // Not url.hash, which is empty for "#", the top of the page.
  if (url.href.includes("#") && url.href.split("#")[0] === location.href.split("#")[0]) return;
  return { link, to: pathOf(url) };
}

/**
 * Holds back whoever is about to leave a page with unsaved work, so that you can ask them first. While
 * `when` is true it holds clicks on links, what a router with `block` does, and lets the browser ask
 * before the tab closes. When `when` turns false, what is held goes on by itself.
 */
export function useLeaveGuard(
  when: boolean,
  options: UseLeaveGuardOptions = {},
): UseLeaveGuardReturn {
  const { links = true, unload = true, router } = options;
  const [held, setHeld] = useState<Held | null>(null);
  const waiting = useRef<Held | null>(null);
  const freeUntil = useRef(0);
  const allow = useStableCallback(options.allow);
  const onAttempt = useStableCallback(options.onAttempt);
  const push = useStableCallback((to: string) =>
    router ? router.push(to) : window.location.assign(to),
  );

  const hold = useCallback((next: Held | null) => {
    waiting.current = next;
    setHeld(next);
  }, []);
  const proceed = useCallback(() => {
    const next = waiting.current;
    if (!next) return;
    hold(null);
    freeUntil.current = performance.now() + GRACE;
    next.go();
  }, [hold]);
  const stay = useCallback(() => hold(null), [hold]);

  useEffect(() => {
    if (!when || !links) return;
    const onClick = (event: MouseEvent) => {
      if (performance.now() < freeUntil.current) return;
      const found = leavesFor(event);
      if (!found || allow(found.to)) return;
      const { link, to } = found;
      // On the window and in the capture phase: before the router's own handler, wherever it listens.
      event.preventDefault();
      event.stopImmediatePropagation();
      // Safari gives a pressed link no focus, and then a dialog has nothing to give it back to.
      link.focus({ preventScroll: true });
      const go = () => {
        if (!link.isConnected) {
          push(to);
          return;
        }
        // Pressed again, it does all it does by itself: the router's options, and the app's handlers.
        link.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, composed: true }),
        );
      };
      hold({ to, go });
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [when, links, allow, hold, push]);

  // Only while it is needed: a page with this listener can't be kept for the back button.
  useEffect(() => {
    if (!when || !unload) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      if (performance.now() < freeUntil.current) return;
      event.preventDefault();
      // For browsers from before 2024.
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [when, unload]);

  useEffect(() => {
    if (!when) return;
    return router?.block?.((to, goOn) => {
      if (performance.now() < freeUntil.current || allow(to)) return false;
      hold({ to, go: goOn ?? (() => push(to)) });
      return true;
    });
  }, [when, router, allow, hold, push]);

  const blocked = useMemo(() => (when && held ? { to: held.to } : null), [when, held]);
  useEffect(() => {
    if (blocked) onAttempt(blocked.to);
    // The work was saved: while asking, or in the very handler that then left, of which only the
    // render tells. Either way nobody has to be asked any more.
    else if (held) proceed();
  }, [blocked, held, onAttempt, proceed]);

  return { blocked, proceed, stay };
}
