"use client";

import { useEffect } from "react";
import { addEntry, goBy, isOnTheWay, isOurs, letScroll, noteScroll } from "../lib/history-entry.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseBackToCloseOptions {
  /** `false` where nobody goes back with a gesture, such as in a wide layout. Default `true`. */
  enabled?: boolean | undefined;
}

const MARK = "glowyxLayers";

/** What closes each layer that is open now, the newest last: one list for all users of the hook. */
const layers: Array<() => void> = [];
/** The address below each entry of ours. A Back from the entry of the first layer leads to the first one. */
let below: readonly string[] = [];
/** Whether the browser has come to its entry by Forward. */
let isForward = false;
/** Whether a link is being pressed that leads to another page. */
let isLinked = false;
let waiting: ReturnType<typeof setTimeout> | undefined;

interface Navigation extends EventTarget {
  currentEntry: { index: number } | null;
  canGoForward: boolean;
}
/** Knows which way the browser has gone. Older ones don't have it. */
const navigation = () => (window as { navigation?: Navigation }).navigation;

/** What stands in the entry that the browser is at: the address below each layer. A reload keeps it. */
function marks(): readonly string[] {
  const found = (history.state as Record<string, unknown> | null)?.[MARK];
  return Array.isArray(found) ? found : [];
}

/** Brings the history in step with the layers: an entry for each one that is open. */
function settle(): void {
  clearTimeout(waiting);
  if (isOnTheWay()) return;
  // Too many: one was closed, or Back came to an entry that was left behind by a link in a dialog. It waits
  // a moment, as a layer that opens in the same press takes the entry over, and so does StrictMode's second run.
  if (marks().length > layers.length) {
    // To go back would call a router off that is still fetching the page of a link.
    if (!isLinked) waiting = setTimeout(leave);
    return;
  }
  try {
    while (marks().length < layers.length) {
      // Routers keep things of their own in the state.
      addEntry({ ...history.state, [MARK]: [...marks(), location.href] });
    }
  } catch {
    // Safari takes no more than a hundred entries in half a minute. Back then leaves the page, as without us.
  }
  below = marks();
}

/** Takes away the entries of layers that are closed. */
function leave(): void {
  const found = marks();
  if (found.length <= layers.length) return;
  if (found[layers.length] !== location.href) {
    // What was open has changed the address, as filters in a drawer do. To go back would undo that, so
    // the entry stays, as a page like any other.
    const state = { ...history.state, [MARK]: found.slice(0, layers.length) };
    History.prototype.replaceState.call(history, state, "");
    return;
  }
  // Come to by Forward, it is passed by in that direction, or nobody would get past it.
  goBy(isForward && navigation()?.canGoForward ? 1 : layers.length - found.length);
}

function onEntry(event: Event): void {
  const { from, navigationType } = event as Event & {
    from: Navigation["currentEntry"];
    navigationType: string | null;
  };
  // Next.js writes into the entry that it has come to.
  if (navigationType === "replace") return;
  isForward = (from?.index ?? 0) < (navigation()?.currentEntry?.index ?? 0);
}

function onClick(event: MouseEvent): void {
  const link = (event.composedPath()[0] as Element).closest?.<HTMLAnchorElement>("a[href]");
  const [address] = location.href.split("#");
  isLinked =
    !!link &&
    /^(_self)?$/.test(link.target) &&
    !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) &&
    link.href.split("#")[0] !== address;
  if (isLinked)
    setTimeout(() => {
      isLinked = false;
    });
}

function onPop(event: Event): void {
  const now = marks().length;
  const isOwn = isOurs(event);
  if (isOwn || now < layers.length) letScroll();
  if (!isOwn && now < layers.length) {
    // A link to a place on the page has no mark either, and leads to another address.
    if (location.href !== below[now]) return;
    for (const close of layers.slice(now).reverse()) {
      try {
        close();
      } catch (error) {
        reportError(error);
      }
    }
  }
  // Once React has rendered: a layer that stays open all the same gets an entry again.
  clearTimeout(waiting);
  waiting = setTimeout(settle);
}

/**
 * Lets the browser's Back, and the back gesture of a phone, close what is open on top instead of leaving
 * the page. While `open` is true there is one entry more in the history, with the same address. Back takes
 * it away and calls `onClose`; closed in another way, the entry is taken away again, unless the address has
 * changed meanwhile. Of several layers each Back closes the one that was opened last.
 *
 * `onClose` may leave it open, to ask about unsaved text first: the next Back is heard again.
 */
export function useBackToClose(
  open: boolean,
  onClose: () => void,
  { enabled = true }: UseBackToCloseOptions = {},
): void {
  const close = useStableCallback(onClose);

  useEffect(() => {
    if (!enabled) return;
    // It stays: there may be a Back to come to an entry of a layer that is long gone. Added twice it is one.
    window.addEventListener("popstate", onPop);
    // Kept whole while a link led elsewhere, the page comes back at the entry of a dialog that is closed.
    window.addEventListener("pageshow", settle);
    window.addEventListener("click", onClick, true);
    navigation()?.addEventListener("currententrychange", onEntry);
    // After a reload the entry of an open layer is still there, and the layer isn't.
    if (marks().length > 0) noteScroll();
    settle();
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !open) return;
    const layer = () => close();
    layers.push(layer);
    settle();
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      settle();
    };
  }, [enabled, open, close]);
}
