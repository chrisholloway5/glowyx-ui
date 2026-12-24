"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface UseScrollRestoreOptions {
  /** Tells two areas of one page apart. Default `"main"`. */
  id?: string | undefined;
  /**
   * Names the visit, not the address: two visits to one page have two names, and Back has the first
   * again. Default: the browser's own key of the history entry. A router's key does as well.
   */
  entry?: string | undefined;
  /** `false` while the content is still loading. Default `true`. */
  ready?: boolean | undefined;
  /** `false` leaves the area alone. Default `true`. */
  enabled?: boolean | undefined;
}

/** From the left and from the top, in px. */
type Position = readonly [x: number, y: number];
/** Each visit with the positions of its areas, the latest visit last. */
type Visits = [entry: string, areas: Record<string, Position>][];

interface Settings {
  id: string;
  entry: string | undefined;
  ready: boolean;
}

/** The visit an element was last seen in. */
interface Seen {
  element: HTMLElement;
  visit: string;
}

const KEY = "glowyx-scroll";
const MOST = 50;
/** How long content may take to grow to the position, in ms. */
const PATIENCE = 3000;

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const isPosition = (value: unknown): value is Position =>
  Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);

function readVisits(): Visits {
  try {
    const visits: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(visits)) return [];
    return visits.filter(
      (visit) => Array.isArray(visit) && typeof visit[0] === "string" && visit[1] instanceof Object,
    );
  } catch {
    return [];
  }
}

function readPosition(visit: string, id: string): Position | null {
  const areas = readVisits().find(([entry]) => entry === visit)?.[1];
  const position = areas && Object.hasOwn(areas, id) ? areas[id] : null;
  return isPosition(position) ? position : null;
}

function writePosition(visit: string, id: string, position: Position) {
  const visits = readVisits();
  const areas = { ...visits.find(([entry]) => entry === visit)?.[1] };
  // The start needs no note, but an older one has to go.
  if (position[0] !== 0 || position[1] !== 0) areas[id] = position;
  else if (id in areas) delete areas[id];
  else return;
  const others = visits.filter(([entry]) => entry !== visit);
  const all: Visits = Object.keys(areas).length > 0 ? [...others, [visit, areas]] : others;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(all.slice(-MOST)));
  } catch {
    // Full, or turned off.
  }
}

/** The browser's history, where it has the Navigation API. */
const historyOf = () => (typeof navigation === "undefined" ? undefined : navigation);

const isNear = (a: number, b: number) => Math.abs(a - b) <= 1;

/**
 * Brings the element to `want` and keeps it there while its content grows or is replaced, until time is
 * up or the reader scrolls. `finish` ends it early.
 */
function bringTo(element: HTMLElement, want: Position, done: () => void) {
  let set: Position = [element.scrollLeft, element.scrollTop];
  // What loads above would else push the position on, and pass for the reader's own scrolling.
  const anchor = element.style.getPropertyValue("overflow-anchor");
  element.style.setProperty("overflow-anchor", "none");

  /** Whether the browser itself put it there, because the content is too short. */
  const isCut = (at: number, most: number, wanted: number) =>
    most < Math.abs(wanted) && Math.abs(at) >= most - 1;
  const movedByReader = () => {
    const { scrollLeft: x, scrollTop: y } = element;
    return !(
      (isNear(x, set[0]) || isCut(x, element.scrollWidth - element.clientWidth, want[0])) &&
      (isNear(y, set[1]) || isCut(y, element.scrollHeight - element.clientHeight, want[1]))
    );
  };
  const apply = () => {
    if (movedByReader()) return finish();
    if (isNear(element.scrollLeft, want[0]) && isNear(element.scrollTop, want[1])) return;
    set = want;
    // At once, also where the element's scroll-behavior is smooth.
    element.scrollTo({ left: want[0], top: want[1], behavior: "instant" });
    set = [element.scrollLeft, element.scrollTop];
  };

  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(apply);
  // The element's own size says nothing about how long its content is: that of its children does.
  const observe = () => {
    for (const child of [element, ...element.children]) sizes?.observe(child);
  };
  const changes = new MutationObserver(() => {
    observe();
    apply();
  });
  const onScroll = () => {
    if (movedByReader()) finish();
  };
  const timer = setTimeout(() => finish(), PATIENCE);

  function finish() {
    clearTimeout(timer);
    sizes?.disconnect();
    changes.disconnect();
    element.removeEventListener("scroll", onScroll);
    if (anchor) element.style.setProperty("overflow-anchor", anchor);
    else element.style.removeProperty("overflow-anchor");
    done();
  }

  observe();
  changes.observe(element, { childList: true, subtree: true, characterData: true });
  element.addEventListener("scroll", onScroll, { passive: true });
  apply();
  return finish;
}

/** Looks after one element until the function it returns is called. */
function keep(element: HTMLElement, settings: Settings, seen: { current: Seen | null }) {
  const { id, entry, ready } = settings;
  const visitNow = () => entry ?? historyOf()?.currentEntry?.key ?? null;
  let visit = visitNow();
  // Noted while the reader scrolls: when the visit is over, its content may be gone already.
  let position: Position = [0, 0];
  let finish: (() => void) | null = null;

  const note = () => {
    // On the way to a position, the place on the way isn't the reader's.
    if (!finish) position = [element.scrollLeft, element.scrollTop];
  };
  const save = () => {
    if (visit !== null && ready && !finish) writePosition(visit, id, position);
  };
  const begin = () => {
    const before = seen.current;
    seen.current = visit === null ? null : { element, visit };
    if (visit === null) return;
    const stored = readPosition(visit, id);
    if (stored) {
      if (ready) {
        const end = bringTo(element, stored, () => {
          finish = null;
          note();
        });
        finish = end;
      }
    } else if (before?.element === element && before.visit !== visit) {
      // The same element with another page in it still stands where that one was left. An address with
      // a hash has a place of its own; "#/" and "#!" are a router's.
      if (!/^#[^/!]/.test(location.hash)) {
        element.scrollTo({ left: 0, top: 0, behavior: "instant" });
      }
    }
    note();
  };
  const leave = () => {
    save();
    finish?.();
  };

  const onEntry = () => {
    const next = visitNow();
    if (next === visit) return;
    leave();
    visit = next;
    begin();
  };
  const onHide = () => {
    if (document.visibilityState === "hidden") save();
  };

  begin();
  element.addEventListener("scroll", note, { passive: true });
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", save);
  const history = entry === undefined ? historyOf() : undefined;
  history?.addEventListener("currententrychange", onEntry);

  return () => {
    leave();
    element.removeEventListener("scroll", note);
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", save);
    history?.removeEventListener("currententrychange", onEntry);
  };
}

/**
 * Brings the scrolling element in `ref` back to where the reader left it, on Back, Forward and a
 * reload, as browsers do for the window alone. A page that a link opens starts at the top.
 */
export function useScrollRestore(
  ref: RefObject<HTMLElement | null>,
  options: UseScrollRestoreOptions = {},
): void {
  const { id = "main", entry, ready = true, enabled = true } = options;
  const [element, setElement] = useState<HTMLElement | null>(null);
  const seen = useRef<Seen | null>(null);

  const look = () => setElement(ref.current);
  // After every render, since only that finds an element that came later or was replaced. And once more
  // in an effect: the ref of an element around this component is still empty in the first.
  useBrowserLayoutEffect(look);
  useEffect(look);

  // Before the paint, so that nobody sees the top first.
  useBrowserLayoutEffect(() => {
    if (!element || !enabled) return;
    return keep(element, { id, entry, ready }, seen);
  }, [element, id, entry, ready, enabled]);
}
