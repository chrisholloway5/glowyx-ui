"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { safeReturnPath, withReturnPath } from "../lib/safe-return-path.js";
import { useDeadline } from "./use-deadline.js";
import { useStableCallback } from "./use-stable-callback.js";

/*
 * What the steps of signing in, signing up and coming back have in common: where the way leads, how long
 * to wait after too many tries, where the focus goes when one step takes the place of another, and when
 * an answer is too late. They keep nothing and send nothing.
 */

export interface UseReturnPathOptions {
  /** Where somebody wanted to go, if the page knows it. Default the `next` in the page's address. */
  next?: string | null | undefined;
  /** Where to go when nobody wanted to go anywhere. Default `"/"`. */
  home?: string | undefined;
}

export interface UseReturnPathReturn {
  /** Where to go once this is done: always a path of this site, or else `home`. */
  path: string;
  /** Adds that path to a link to another step, as `next`. Without one, the link stays as it is. */
  carry: (href: string) => string;
}

const onPopState = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
};
const nextInAddress = () => new URLSearchParams(window.location.search).get("next");
const nobodyKnows = () => null;

/**
 * Where the way through the steps leads. Anybody can send somebody a link to a sign-in page, with an
 * address of their own in it: whatever leads to another site counts as none. A server that redirects has
 * to look at it again, with `safeReturnPath`.
 */
export function useReturnPath({
  next,
  home = "/",
}: UseReturnPathOptions = {}): UseReturnPathReturn {
  const inAddress = useSyncExternalStore(onPopState, nextInAddress, nobodyKnows);
  const asked = safeReturnPath(next ?? inAddress, { fallback: "" });
  return useMemo(
    () => ({
      path: asked || home,
      carry: (href: string) => (asked ? withReturnPath(href, asked) : href),
    }),
    [asked, home],
  );
}

export interface UseWaitUntilReturn {
  /** `true` until the moment has come. */
  waiting: boolean;
  /** The moment as a time of day, such as "2:32 PM". Empty without one. */
  time: string;
}

const MINUTE = 60_000;

/**
 * A wait that was set by a server, such as `retryAt` of useFormSubmit. It is told as a time of day and
 * not as seconds that run down: a screen reader can say it once, and it is still true afterwards.
 */
export function useWaitUntil(until: number | null, locale?: string): UseWaitUntilReturn {
  const { expired } = useDeadline(until);
  const waiting = until !== null && !expired;
  return {
    waiting,
    time:
      until === null
        ? ""
        : new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(
            // Up to the next whole minute, or it would be too early by the clock on the wall.
            Math.ceil(until / MINUTE) * MINUTE,
          ),
  };
}

/**
 * For the title of what changes in place: it gets the focus when `step` changes, so that a screen reader
 * goes on there, and never as the page loads. The title needs `tabIndex={-1}`.
 */
export function useStepFocus<Title extends HTMLElement = HTMLElement>(
  step: string,
): RefObject<Title> {
  const title = useRef<Title>(null);
  const last = useRef(step);
  useEffect(() => {
    if (last.current === step) return;
    last.current = step;
    title.current?.focus();
  }, [step]);
  return title as RefObject<Title>;
}

/**
 * Calls `drop` when somebody follows a link while `pending`: they have gone on, and the answer that is
 * still to come mustn't fetch them back. A page that is slow to load leaves this one alive until then.
 */
export function useGoneOn(pending: boolean, drop: () => void): void {
  const goneOn = useStableCallback(drop);
  const onClick = useCallback(
    (event: MouseEvent) => {
      const link = (event.composedPath()[0] as Element | undefined)?.closest?.("a[href]");
      const isElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (!link || event.button !== 0 || isElsewhere) return;
      const { target, hash, pathname, search } = link as HTMLAnchorElement;
      if (target && target !== "_self") return;
      // A place on this page.
      if (hash && pathname === location.pathname && search === location.search) return;
      goneOn();
    },
    [goneOn],
  );
  useEffect(() => {
    if (!pending) return;
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pending, onClick]);
}
