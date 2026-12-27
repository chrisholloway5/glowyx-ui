import { useCallback, useEffect, useRef } from "react";

/** Our mark on an entry in the browser's history. */
const MARK = "productListPanel";

/**
 * While the panel with the filters is open it has an entry of its own in the browser's history, so that
 * Back shuts it, as people with a phone expect, and leaves the list and the page as they are. Returns
 * what lets the entry stay: the address with the new filters takes its place.
 */
export function useBackShuts(isOpen: boolean, setOpen: (isOpen: boolean) => void): () => void {
  /** Whether the entry is ours to take out again. */
  const isOurs = useRef(false);
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!isOpen) return;
    // In development React runs this twice, and the entry is still there.
    clearTimeout(leaving.current);
    if (!isOurs.current) {
      // With what a router keeps there, or it wouldn't know the entry when Back leads to it.
      history.pushState({ ...history.state, [MARK]: true }, "");
      isOurs.current = true;
    }
    const onBack = () => {
      isOurs.current = false;
      setOpen(false);
    };
    addEventListener("popstate", onBack);
    return () => {
      removeEventListener("popstate", onBack);
      leaving.current = setTimeout(() => {
        // Unless the app has gone on to another page by itself.
        if (isOurs.current && history.state?.[MARK]) history.back();
        isOurs.current = false;
      });
    };
  }, [isOpen, setOpen]);
  return useCallback(() => {
    if (!isOurs.current) return;
    isOurs.current = false;
    const state = { ...history.state };
    delete state[MARK];
    history.replaceState(state, "");
  }, []);
}

/**
 * Leads back to the start of the list when somebody far down in it changes what is in it. Otherwise
 * they would stand in the middle of other products, or below the last one of a shorter list.
 */
export function useListStart() {
  const start = useRef<HTMLDivElement>(null);
  const isAsked = useRef(false);
  const isHeld = useRef(false);
  const go = useCallback(() => {
    const list = start.current;
    if (!isAsked.current || isHeld.current || !list) return;
    isAsked.current = false;
    // The page's scroll padding may hold the room for the bars, and the margin the rest.
    const room =
      (Number.parseFloat(getComputedStyle(list).scrollMarginTop) || 0) +
      (Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    if (list.getBoundingClientRect().top < room)
      list.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);
  // Once the new products are drawn.
  useEffect(go);
  /** To be called with a change that somebody makes. Back keeps the place that the browser knows. */
  const ask = useCallback(() => {
    isAsked.current = true;
  }, []);
  /** While a panel lies over the page it can't scroll, and what is asked for waits. */
  const hold = useCallback(
    (isOver: boolean) => {
      if (isOver) isHeld.current = true;
      else
        setTimeout(() => {
          isHeld.current = false;
          go();
        });
    },
    [go],
  );
  return { start, ask, hold };
}
