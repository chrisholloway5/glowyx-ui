"use client";

import { Component, useEffect, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { focusTarget } from "../../lib/skip-link-target.js";

export interface RouteAnnouncerProps {
  /**
   * The path of the page, such as "/orders/12". Another one is a new page. What follows a `?` or a `#`
   * doesn't count.
   */
  path: string | null | undefined;
  /**
   * Where the focus goes: to the first `h1`, to `main`, to an element of your own, or nowhere. Default
   * `"heading"`.
   */
  focus?: "heading" | "main" | "none" | (() => HTMLElement | null) | undefined;
  /**
   * Whether the title of the new page is read out. By default only where the focus stays where it is, as
   * a heading that gets it is read out anyway.
   */
  announce?: boolean | undefined;
  /** The title of the page. Default: that of the document, or its `h1` when that stays the same. */
  title?: string | (() => string) | undefined;
  /** Makes the text that is read out from the title. Default: the title alone. */
  message?: ((title: string) => string) | undefined;
  /**
   * `"top"` takes each new page to its start, for a router that doesn't. Back and Forward keep the place
   * that the browser gives back. Default `"keep"`.
   */
  scroll?: "top" | "keep" | undefined;
}

/** So long it waits for the new page, and so often it looks, in ms. */
const LONGEST = 1000;
const STEP = 50;

const mains = ["main,[role=main]"];
const headings = ["main h1,[role=main] h1", "h1"];
/** What keeps the focus while it is open, or gives it back to its button once it has closed. */
const overlays = "dialog,[role=dialog],[role=alertdialog],[role=menu],[data-ending-style]";
/** Where people may be about to type, or to choose. */
const fields =
  "input:not([type=submit],[type=button],[type=image],[type=reset]),select,textarea,[contenteditable]:not([contenteditable=false])";

/** The page just before it changed. */
interface Before {
  heading: Element | undefined;
  text: string | null | undefined;
  title: string;
  active: Element | null;
}

/**
 * Notes the old page just before React takes it away: only a class is told of that moment. A heading
 * that is found afterwards may still be the old one.
 */
class Watcher extends Component<{ place: string; note: () => void }> {
  override getSnapshotBeforeUpdate(last: { place: string }): null {
    if (last.place !== this.props.place) this.props.note();
    return null;
  }
  // React asks for this beside the other.
  override componentDidUpdate(): void {}
  override render(): null {
    return null;
  }
}

/** Behind a modal dialog all is hidden from screen readers, and so not there yet. */
const isThere = (element: Element) =>
  !element.closest("[inert],[aria-hidden=true]") &&
  (element.checkVisibility?.({ visibilityProperty: true }) ?? true);

/** The first of its kind in the nearest box that has one: an app in a part of a page stays in there. */
function nearest(from: Element | null, selectors: readonly string[]): HTMLElement | undefined {
  for (let box = from?.parentElement; box; box = box.parentElement) {
    for (const selector of selectors) {
      const found = [...box.querySelectorAll<HTMLElement>(selector)].find(isThere);
      if (found) return found;
    }
  }
  return undefined;
}

/** The place that the address names, as in "/help#refunds". */
function namedPlace(): HTMLElement | null {
  const id = location.hash.slice(1);
  try {
    return id ? document.getElementById(decodeURIComponent(id)) : null;
  } catch {
    // Not everything in an address is written in its code, "#50%" for instance.
    return document.getElementById(id);
  }
}

function scrollToTop(from: Element | null) {
  const main = nearest(from, mains) ?? document.body;
  main.scrollTo({ top: 0, behavior: "instant" });
  for (let at: Element = main; ; ) {
    const box = findScroller(at, "y") ?? pageOf(main);
    box.scrollTo({ top: 0, behavior: "instant" });
    if (box === pageOf(main)) return;
    at = box;
  }
}

/** Whether something else has the focus by now, and is to keep it. */
function isTaken(before: Element | null | undefined): boolean {
  const { activeElement: now, body } = document;
  if (!now || now === body) return false;
  if (now.matches(fields)) return true;
  // A menu that closes gives the focus back to its button in the header. Nobody waits for it there.
  return now !== before && now.closest(mains.join()) !== null;
}

/** Also in one that is on its way out: at its end it would take the focus back from the new page. */
const isInOverlay = () => !!document.activeElement?.closest(overlays);

/**
 * Tells screen readers that the page of an app has changed, and puts the focus where the new one
 * begins. Render it once, always, near the root. Nothing of it can be seen.
 */
export function RouteAnnouncer({
  path,
  focus = "heading",
  announce: wantsWords,
  title,
  message = (words) => words,
  scroll = "keep",
}: RouteAnnouncerProps) {
  const { announce, region } = useAnnounce();
  const holder = useRef<HTMLSpanElement>(null);
  const place = path?.split(/[?#]/)[0] ?? "";

  const before = useRef<Before | undefined>(undefined);
  const note = useStableCallback(() => {
    const heading = nearest(holder.current, headings);
    before.current = {
      heading,
      text: heading?.textContent,
      title: document.title,
      active: document.activeElement,
    };
  });

  /** The path of the address. With Back it is another one before the page is. */
  const address = useRef<string | undefined>(undefined);
  const wentBack = useRef(false);
  useEffect(() => {
    const onPopState = () => {
      wentBack.current = location.pathname !== address.current;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const shown = useRef(place);
  const startsAtTop = useRef(false);
  // Before the new page is painted, or it would show for a moment where the old one was scrolled to.
  useIsomorphicLayoutEffect(() => {
    address.current = location.pathname;
    startsAtTop.current = place !== shown.current && scroll === "top" && !wentBack.current;
    wentBack.current = false;
    if (startsAtTop.current) scrollToTop(holder.current);
  }, [place, scroll]);

  /** Whether the focus has gone to the new page. `undefined`: not yet, `false`: it stays where it is. */
  const moveFocus = useStableCallback((heading: HTMLElement | undefined): boolean | undefined => {
    if (focus === "none" || isTaken(before.current?.active)) return false;
    if (isInOverlay()) return undefined;
    const named = namedPlace();
    if (named && startsAtTop.current) named.scrollIntoView({ block: "start", behavior: "instant" });
    const main = nearest(holder.current, mains);
    const own =
      typeof focus === "function"
        ? focus()
        : focus === "main"
          ? (main ?? heading)
          : (heading ?? main);
    const target = named ?? own;
    return (target && focusTarget(target)) || undefined;
  });

  /** Reads out the title once it is known, and says whether there is nothing more to do. */
  const speak = useStableCallback(
    (heading: HTMLElement | undefined, moved: boolean | undefined, isLate: boolean): boolean => {
      if (wantsWords === undefined && moved === undefined) return false;
      if (!(wantsWords ?? !moved)) return true;
      const own = typeof title === "function" ? title() : title;
      const isNew = document.title !== before.current?.title;
      // An app often writes the title of the document a moment later.
      if (!isLate && !isNew && own === undefined) return false;
      const words = own ?? ((!isNew && heading?.textContent?.trim()) || document.title);
      if (words) announce(message(words));
      return true;
    },
  );

  useEffect(() => {
    if (place === shown.current) return;
    shown.current = place;
    // What was still to be said of the page before.
    announce("");
    const since = Date.now();
    let moved: boolean | undefined;
    let isDone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = () => {
      const isLate = Date.now() - since >= LONGEST;
      const heading = nearest(holder.current, headings);
      const old = before.current;
      const isNew = !!heading && (heading !== old?.heading || heading.textContent !== old.text);
      if (isNew || isLate) {
        moved ??= moveFocus(heading) ?? (isLate ? false : undefined);
        isDone ||= speak(heading, moved, isLate) === true;
      }
      if (moved === undefined || !isDone) timer = setTimeout(look, STEP);
    };
    // Whoever has gone on already is somewhere else.
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === "Tab") moved ??= false;
    };
    document.addEventListener("keydown", onKeyDown, true);
    look();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [place, announce, moveFocus, speak]);

  return (
    // Out of the flow, so that it is no part of a layout.
    <span ref={holder} data-slot="route-announcer" className="absolute size-0 overflow-hidden">
      <Watcher place={place} note={note} />
      {region}
    </span>
  );
}
