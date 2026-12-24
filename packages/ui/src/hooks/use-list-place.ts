"use client";

import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";
import { findScroller, pageOf } from "../lib/scroll-range.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseListPlaceOptions {
  /** The list's address with its filters: each of them has a place of its own. */
  key: string;
  /** How many products are in the list now. */
  count: number;
  /**
   * Called once on a return when more were loaded before: load until there are `count` again. Hand back
   * the promise if you have one, since it says when no more will come.
   */
  onNeed?: ((count: number) => unknown) | undefined;
  /**
   * Whether people come back to the list, from a router that knows it. Default: found out from the
   * browser's Back and Forward, which it hears once a list has been on the page.
   */
  returning?: boolean | undefined;
}

export interface UseListPlaceReturn {
  /** The ref for the list, or for any element round its links. */
  restore: RefCallback<HTMLElement>;
  /** What to spread on the link of a product, one for each: `<a href="…" {...remember(product.id)}>`. */
  remember: (id: string | number) => { "data-list-place": string };
}

/** Where somebody left a list. */
interface Place {
  /** The product that was pressed, then those round it, the nearest first. */
  ids: string[];
  count: number;
  /** From the top of what scrolls to the link, in px. */
  top: number;
  /** Pressed with the keyboard, so the focus has to be seen. */
  keyboard: boolean;
}

const STORE = "glowyx-list-place";
const MOST_LISTS = 20;
/** How many products on each side stand in for one that is gone. */
const NEIGHBOURS = 12;

/** How long to wait for the products, in ms. */
const PATIENCE = 10_000;
/** The same after some have come, when nobody says whether these were all. */
const QUIET = 3000;
/** For what has been loaded to be drawn. */
const DRAWN = 300;

function readPlaces(): [key: string, place: Place][] {
  try {
    const places: unknown = JSON.parse(sessionStorage.getItem(STORE) ?? "[]");
    if (!Array.isArray(places)) return [];
    return places.filter(
      (one) => typeof one?.[0] === "string" && Array.isArray(one[1]?.ids) && one[1].top >= -1e9,
    );
  } catch {
    // Turned off, or not ours.
    return [];
  }
}

/** Keeps the place of a list, or forgets it when there is none any more. */
function writePlace(key: string, place?: Place) {
  const places = readPlaces().filter(([other]) => other !== key);
  if (place) places.push([key, place]);
  try {
    sessionStorage.setItem(STORE, JSON.stringify(places.slice(-MOST_LISTS)));
  } catch {
    // Full, or turned off.
  }
}

const withoutHash = (address: string) => address.split("#")[0];

/**
 * The address that Back or Forward has led to, until somebody presses something there: from then on
 * the same address is a new visit. Undefined before the first look.
 */
let backAt: string | null | undefined;

/** Listens for good, for the whole page: when a list mounts, the event that led to it is over. */
function watchHistory() {
  if (backAt !== undefined) return;
  const [load] = performance.getEntriesByType?.("navigation") ?? [];
  const { type, name } = (load ?? {}) as Partial<PerformanceNavigationTiming>;
  backAt = type === "back_forward" && name ? name : null;
  const forget = () => {
    backAt = null;
  };
  // Captured, to be there before a router that draws the list in the event.
  addEventListener("popstate", () => (backAt = location.href), true);
  for (const press of ["pointerdown", "keydown", "click"]) addEventListener(press, forget, true);
}

function isReturn(): boolean {
  watchHistory();
  return typeof backAt === "string" && withoutHash(backAt) === withoutHash(location.href);
}

const linksOf = (list: Element) => [...list.querySelectorAll<HTMLElement>("[data-list-place]")];
const idOf = (link: HTMLElement) => link.dataset.listPlace ?? "";

/** What scrolls the list, and where its upper edge is in the window. */
function viewOf(list: Element) {
  const box = findScroller(list, "y");
  const scroller = box ?? pageOf(list);
  return { scroller, edge: box ? box.getBoundingClientRect().top + box.clientTop : 0 };
}

function placeOf(list: Element, link: HTMLElement, keyboard: boolean, count: number): Place {
  const all = linksOf(list).map(idOf);
  const at = all.indexOf(idOf(link));
  const ids = [idOf(link)];
  for (let far = 1; far <= NEIGHBOURS; far++) {
    // The one after it first: it has moved up into the gap.
    for (const id of [all[at + far], all[at - far]]) if (id !== undefined) ids.push(id);
  }
  return { ids, count, keyboard, top: link.getBoundingClientRect().top - viewOf(list).edge };
}

/** Scrolls until the link is as far from the top as it was. `false` while the page is too short for it. */
function scrollBack(list: Element, link: HTMLElement, { top }: Place): boolean {
  const { scroller, edge } = viewOf(list);
  const box = link.getBoundingClientRect();
  // The window may be lower than it was, as on a phone that has been turned.
  const wanted = Math.min(top, Math.max(0, scroller.clientHeight - box.height));
  const before = scroller.scrollTop;
  const target = before + box.top - edge - wanted;
  // At once, also where the page scrolls smoothly.
  scroller.scrollTo({ top: target, behavior: "instant" });
  return target <= 0 || Math.abs(scroller.scrollTop - target) <= 1;
}

function focusBack(list: Element, link: HTMLElement, keyboard: boolean) {
  const { activeElement: focused, body } = link.ownerDocument;
  // Somebody, or the page, has put it to use already.
  if (focused && focused !== body && !focused.contains(list)) return;
  // TypeScript doesn't know the option yet.
  const options: FocusOptions & { focusVisible: boolean } = {
    preventScroll: true,
    focusVisible: keyboard,
  };
  link.focus(options);
  // Nor do some browsers, which show a ring to people who pressed with a finger. Without the focus,
  // Tab still goes on from here.
  if (!keyboard && link.matches(":focus-visible")) link.blur();
}

let holders = 0;
let ownRestoration: ScrollRestoration = "auto";

/** Keeps the browser from going to its pixel. The returned function lets it again, once it would have. */
function holdRestoration(): () => void {
  if (holders++ === 0) ownRestoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  const letGo = () =>
    setTimeout(() => {
      if (--holders === 0) history.scrollRestoration = ownRestoration;
    }, DRAWN);
  // As soon as that, and not on leaving: then the entry is another page's, and this one's would stay
  // "manual" for good.
  return () => {
    if (document.readyState === "complete") letGo();
    else addEventListener("load", letGo, { once: true });
  };
}

/** What the list looks like now. */
interface Shown {
  list: Element | null;
  count: number;
}

/** Tries at each `look` until the product is back at its height, time is up or somebody scrolls. */
function bringBack(place: Place, answer: unknown, shown: () => Shown, done: () => void) {
  const letGo = holdRestoration();
  const reader = new AbortController();
  const promised = answer instanceof Promise;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen = shown().count;
  /** Nobody expects more products. */
  let complete = false;

  const end = () => {
    if (reader.signal.aborted) return;
    clearTimeout(timer);
    reader.abort();
    letGo();
  };
  const finish = () => {
    done();
    end();
  };
  const look = () => {
    const { list, count } = shown();
    if (reader.signal.aborted) return;
    if (count >= place.count) complete = true;
    else if (count !== seen && !promised) waitFor(QUIET);
    seen = count;
    if (!list) return;
    const links = linksOf(list);
    const find = (id: string | undefined) => links.find((link) => idOf(link) === id);
    const link = find(place.ids[0]) ?? (complete ? find(place.ids.find(find)) : undefined);
    if (!link) return;
    // Too short a page is waited for, unless it stays that short.
    if (!scrollBack(list, link, place) && !complete) return;
    focusBack(list, link, place.keyboard);
    finish();
  };
  function waitFor(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      complete = true;
      look();
      finish();
    }, ms);
  }

  waitFor(PATIENCE);
  if (promised) {
    const drawn = () => {
      if (!reader.signal.aborted) waitFor(DRAWN);
    };
    answer.then(drawn, drawn);
  }
  for (const act of ["wheel", "touchmove", "pointerdown", "keydown"]) {
    addEventListener(act, finish, { capture: true, passive: true, signal: reader.signal });
  }
  return { look, end };
}

/** One return to one list. */
interface Visit {
  key: string;
  /** Null when there is nothing to go back to, or no more. */
  place: Place | null;
  /** What `onNeed` gave, once it was called. */
  asked?: { answer: unknown } | undefined;
}

/**
 * Brings people who come back to a list to the product they had pressed, as high in the window as it
 * was. A browser remembers pixels: with "Load more" the list is short again, and they land anywhere.
 *
 * It does nothing on a first visit, after a reload, and once somebody scrolls or presses a key. From
 * then on the product is forgotten too, until the next one is pressed.
 *
 * @example
 * const { restore, remember } = useListPlace({
 *   key: shopQueryHref(coats, query, {}, pathname),
 *   count: products.length,
 *   onNeed: (count) => loadUntil(count),
 * });
 *
 * <ul ref={restore}>
 *   {products.map(({ id, href, name }) => (
 *     <li key={id}>
 *       <a href={href} {...remember(id)}>{name}</a>
 *     </li>
 *   ))}
 * </ul>
 */
export function useListPlace({
  key,
  count,
  onNeed,
  returning,
}: UseListPlaceOptions): UseListPlaceReturn {
  // In state, since a list often comes after its skeleton.
  const [list, restore] = useState<HTMLElement | null>(null);
  const visit = useRef<Visit | null>(null);
  const look = useRef<(() => void) | null>(null);
  const need = useStableCallback((wanted: number) => onNeed?.(wanted));
  const shown = useRef<Shown>({ list: null, count });
  useIsomorphicLayoutEffect(() => {
    shown.current = { list, count };
  }, [list, count]);

  useEffect(() => {
    if (!list) return;
    let isSettled = false;
    // Somebody has gone on in the list. If they leave it by another link than a product's, Back must
    // not take them to the product of last time. Once only: many scroll on a little while the page of
    // the product they pressed is on its way. The browser's own Forward isn't heard here.
    const forget = (event: Event) => {
      const { altKey, metaKey, ctrlKey } = event as KeyboardEvent;
      if (isSettled || altKey || metaKey || ctrlKey) return;
      isSettled = true;
      writePlace(key);
    };
    const onClick = (event: MouseEvent) => {
      // Another tab: this one stays where it is.
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLElement>("[data-list-place]");
      if (!link || !list.contains(link)) return;
      // The ring comes back for whom it was there.
      const keyboard = link.matches(":focus-visible");
      writePlace(key, placeOf(list, link, keyboard, shown.current.count));
    };
    const listening = new AbortController();
    const { signal } = listening;
    for (const act of ["pointerdown", "keydown", "click", "wheel", "touchmove"]) {
      addEventListener(act, forget, { capture: true, passive: true, signal });
    }
    // Captured: a router leaves the page in the link's own handler. The window has been asked before.
    list.addEventListener("click", onClick, { capture: true, signal });
    return () => listening.abort();
  }, [list, key]);

  // Before the paint, so that nobody sees the top first.
  useIsomorphicLayoutEffect(() => {
    const isBack = isReturn();
    if (visit.current?.key !== key) {
      const stored = (returning ?? isBack) && readPlaces().find(([own]) => own === key);
      visit.current = { key, place: stored ? stored[1] : null };
    }
    const here = visit.current;
    const { place } = here;
    if (!place) return;
    if (!here.asked && shown.current.count < place.count) {
      here.asked = { answer: need(place.count) };
    }
    const back = bringBack(
      place,
      here.asked?.answer,
      () => shown.current,
      () => {
        here.place = null;
      },
    );
    look.current = back.look;
    return () => {
      look.current = null;
      back.end();
    };
  }, [key, returning, need]);

  // After every render: the products may be there now.
  useIsomorphicLayoutEffect(() => look.current?.());

  const remember = useCallback((id: string | number) => ({ "data-list-place": String(id) }), []);
  return { restore, remember };
}
