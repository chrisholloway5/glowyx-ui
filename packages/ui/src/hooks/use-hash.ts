"use client";

import { useReducer } from "react";
import { useStore } from "../lib/use-store.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseHashOptions {
  /** The value on a server and until React has taken the page over. Default `""`. */
  server?: string | undefined;
}

interface SetHashOptions {
  history?: "replace" | "push" | undefined;
  scroll?: boolean | undefined;
}

type SetHash = (next: string | null, options?: SetHashOptions) => void;

const listeners = new Set<() => void>();

/** What the browser wouldn't write: it refuses many in a row, and any in some frames. */
let refused: { href: string; hash: string } | undefined;

function read(): string {
  if (refused?.href === location.href) return refused.hash;
  const raw = location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    // Such as "#50%", which somebody wrote by hand.
    return raw;
  }
}

const tell = () => {
  for (const listener of [...listeners]) listener();
};

// Next.js writes the address while React commits, and nothing may render then.
const tellSoon = () => queueMicrotask(tell);
// For routers in browsers that don't tell of new entries: the link writes the address first.
const tellNextFrame = () => requestAnimationFrame(tell);

/** Tells of every change of the address, a router's too. Older browsers don't have it. */
const navigationOf = () => (window as { navigation?: EventTarget }).navigation;

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("hashchange", tell);
    window.addEventListener("popstate", tell);
    window.addEventListener("click", tellNextFrame, true);
    navigationOf()?.addEventListener("currententrychange", tellSoon);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("hashchange", tell);
    window.removeEventListener("popstate", tell);
    window.removeEventListener("click", tellNextFrame, true);
    navigationOf()?.removeEventListener("currententrychange", tellSoon);
  };
}

/** What the entry in the history keeps, for the entry that takes its place. */
function keptState(): unknown {
  const state: unknown = history.state;
  if (state === null || typeof state !== "object" || !("__NA" in state)) return state;
  // Next.js takes a change with its own mark for one of its own, and would later write the old
  // address over it. Without the mark it follows, and puts the mark back.
  // eslint-disable-next-line -- it is only kept out of the rest
  const { __NA, ...rest } = state;
  return rest;
}

const setHash: SetHash = (next, { history: mode = "replace", scroll = false } = {}) => {
  const hash = (next ?? "").replace(/^#/, "");
  const same = hash === read();
  if (same && !(scroll && hash)) return;
  const url = new URL(location.href);
  // The browser leaves a % as it is, and drops these other three.
  url.hash = hash.replace(/[%\t\n\r]/g, encodeURIComponent);
  refused = undefined;
  try {
    if (scroll && hash) {
      // The browser's own way, for the scroll, `:target` and the place where Tab goes on from.
      const state = keptState();
      if (mode === "push" && !same) location.assign(url.href);
      else {
        location.replace(url.href);
        history.replaceState(state, "", url.href);
      }
    } else if (mode === "push") history.pushState(null, "", url.href);
    else history.replaceState(keptState(), "", url.href);
  } catch {
    refused = { href: location.href, hash };
  }
  tell();
};

/**
 * The part of the address after `#`, without the sign and decoded, and a function that changes it: for
 * the tab, the section or the answer that a link should open. `""` when there is none.
 *
 * `setHash` changes the entry in the browser's history in place and scrolls nothing. With
 * `{ history: "push" }` Back returns to the one before, with `{ scroll: true }` the browser goes to the
 * element with that id, as a link would. `null` takes the `#` away as well. It is always the same
 * function, and every `useHash` on the page hears of it. Anybody can write anything into an address, so
 * compare the value with those you know.
 */
export function useHash(options: UseHashOptions = {}): [hash: string, setHash: SetHash] {
  const { server = "" } = options;
  const hash = useStore(subscribe, read, () => server);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);

  // React looks at the real value only after the first paint, which would show the wrong tab.
  useIsomorphicLayoutEffect(() => {
    if (read() !== hash) renderAgain();
  }, []);

  return [hash, setHash];
}
