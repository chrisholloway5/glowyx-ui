"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { safeReturnPath, withReturnPath } from "../lib/safe-return-path.js";
import { useDeadline } from "./use-deadline.js";
import { useFormatLocale } from "./use-format-locale.js";
import { useHydrated } from "./use-hydrated.js";
import { useStableCallback } from "./use-stable-callback.js";

/*
 * What the steps of signing in, signing up and coming back have in common: where the way leads, how long
 * to wait after too many tries, where the focus goes when one step takes the place of another, when an
 * answer is too late and when somebody comes back. They keep nothing and send nothing.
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
 * How long to wait after one try too many: what the server says in its `retryAfter`, and a minute where it
 * says no more than that it was too often. `Number(reply.headers.get("retry-after"))` is 0 without that
 * header and NaN with a date in it, and neither means that the password or the code was wrong.
 */
export function secondsToWait(retryAfter: number | undefined): number | undefined {
  if (retryAfter === undefined) return undefined;
  return Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60;
}

/** The time of day, with the day where the same time comes round before it. */
function timeWords(
  until: number,
  left: number,
  locale: Intl.LocalesArgument,
  timeZone: string | undefined,
): string {
  const days = left / (24 * 60 * MINUTE);
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    ...(days > 6 ? { month: "long", day: "numeric" } : days > 0.5 && { weekday: "long" }),
    // Up to the next whole minute, or it would be too early by the clock on the wall.
  }).format(Math.ceil(until / MINUTE) * MINUTE);
}

/**
 * A wait that was set by a server, such as `retryAt` of useFormSubmit. It is told as a time of day and
 * not as seconds that run down: a screen reader can say it once, and it is still true afterwards. For a
 * wait of more than half a day it names the day as well.
 */
export function useWaitUntil(until: number | null, locale?: string): UseWaitUntilReturn {
  const { expired, remaining } = useDeadline(until);
  const language = useFormatLocale(locale);
  // A server knows neither the reader's language nor their time zone, so both begin with the same ones.
  const timeZone = useHydrated() ? undefined : "UTC";
  const waiting = until !== null && !expired;
  return {
    waiting,
    time: until === null ? "" : timeWords(until, remaining ?? 0, language, timeZone),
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
 * How often somebody has come back to this page with the browser's back button, where the browser shows
 * it as it was left. As the `key` of a password's Field it empties that one: the next person at this
 * device would find the password in it.
 */
export function useReturns(): number {
  const [returns, setReturns] = useState(0);
  useEffect(() => {
    const onPageShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) setReturns((last) => last + 1);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  return returns;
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
