"use client";

import { useEffect } from "react";
import { addEntry, letScroll } from "../lib/history-entry.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseBackToCloseOptions {
  /** `false` where nobody goes back with a gesture, such as in a wide layout. Default `true`. */
  enabled?: boolean | undefined;
}

const MARK = "glowyxLayers";

/** What closes each layer that is open now, the newest last: one list for all users of the hook. */
const layers: Array<() => void> = [];
/** The address below each entry of ours. A Back from the entry of the first layer leads to the first one. */
const below: string[] = [];
/** Whether we are on our way back ourselves. A browser goes later, and tells it with a popstate. */
let isLeaving = false;
let waiting: ReturnType<typeof setTimeout> | undefined;

/** How many layers the entry stands for that the browser is at. */
const depth = () => Number((history.state as Record<string, unknown> | null)?.[MARK]) || 0;

/** Brings the history in step with the layers: an entry for each one that is open. */
function settle(): void {
  clearTimeout(waiting);
  if (isLeaving) return;
  // Too many: one was closed, or Back came to an entry that was left behind by a link in a dialog. It waits
  // a moment, as a layer that opens in the same press takes the entry over, and so does StrictMode's second run.
  if (depth() > layers.length) {
    waiting = setTimeout(() => {
      const tooMany = depth() - layers.length;
      if (tooMany <= 0) return;
      isLeaving = true;
      history.go(-tooMany);
    });
    return;
  }
  try {
    for (let at = depth(); at < layers.length; at += 1) {
      below[at] = location.href;
      // Routers keep things of their own in the state.
      addEntry({ ...history.state, [MARK]: at + 1 });
    }
  } catch {
    // Safari takes no more than a hundred entries in half a minute. Back then leaves the page, as without us.
  }
}

function onPop(): void {
  const now = depth();
  if (isLeaving || now < layers.length) letScroll();
  if (!isLeaving && now < layers.length) {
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
  isLeaving = false;
  // Once React has rendered: a layer that stays open all the same gets an entry again.
  clearTimeout(waiting);
  waiting = setTimeout(settle);
}

/**
 * Lets the browser's Back, and the back gesture of a phone, close what is open on top instead of leaving
 * the page. While `open` is true there is one entry more in the history, with the same address. Back takes
 * it away and calls `onClose`; closed in another way, the entry is taken away again. Of several layers each
 * Back closes the one that was opened last.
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
    // After a reload the entry of an open layer is still there, and the layer isn't.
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
