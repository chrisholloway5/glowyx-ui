"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface UseScrollSpyOptions {
  /** The ids of the sections, or of their headings, in the order they stand on the page. */
  ids: readonly string[];
  /**
   * How far below the upper edge a section counts as reached, in px. Default `"scroll-padding"`: where
   * a link to it stops, by the page's `scroll-padding-top` and the section's own `scroll-margin-top`.
   */
  offset?: number | "scroll-padding" | undefined;
  /** The element that scrolls, when it isn't the page. */
  target?: RefObject<HTMLElement | null> | undefined;
  /** What `goTo` does with the address: a new step in the history, none, or nothing at all. Default `"push"`. */
  hash?: "push" | "replace" | false | undefined;
}

export interface UseScrollSpyReturn {
  /** The section the reader is in. `null` above the first one, and on a server. */
  active: string | null;
  /** Every section that is in view, in the order of `ids`. */
  visible: string[];
  /** Scrolls to a section, puts it in the address and moves the focus there. The same function in every render. */
  goTo: (id: string) => void;
}

type Offset = number | "scroll-padding";
type Reading = Pick<UseScrollSpyReturn, "active" | "visible">;

/** The section somebody chose. It stays active until they scroll away from it. */
interface Hold {
  id: string;
  /** Where the jump ends: a link ends at the scroll-padding, whatever the hook's own offset. */
  offset: Offset;
  /** How far down the section stood when the jump was over. `undefined` on the way. */
  top?: number | undefined;
}

interface View {
  /** Where the scrolling content begins in the window. */
  origin: number;
  at: number;
  max: number;
  height: number;
}

interface GoTo {
  smooth: boolean;
  hash: UseScrollSpyOptions["hash"];
}

const NOTHING: Reading = { active: null, visible: [] };
/** A jump is over when the page has stood still for this long; the first step may take longer. In ms. */
const STILL = 150;
const START = 400;
/** As far as a jump may miss, or the page move, and it still counts as the same place. In px. */
const NEAR = 4;

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const pageOf = (doc: Document) => (doc.scrollingElement ?? doc.documentElement) as HTMLElement;

function viewOf(scroller: HTMLElement): View {
  const page = scroller === pageOf(scroller.ownerDocument);
  return {
    origin: page ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop,
    at: scroller.scrollTop,
    max: Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    height: scroller.clientHeight,
  };
}

/** A length as computed styles have it: "64px", "10%" or "calc(10% + 8px)". */
function lengthOf(value: string, whole: number): number {
  let sum = 0;
  for (const [, number = "", unit] of value.matchAll(/([+-]?\s*[\d.]+)(px|%)/g)) {
    const amount = Number(number.replace(/\s/g, ""));
    sum += unit === "%" ? (amount * whole) / 100 : amount;
  }
  return sum;
}

function paddingOf(scroller: HTMLElement, height: number): number {
  return lengthOf(getComputedStyle(scroller).getPropertyValue("scroll-padding-top"), height);
}

function marginOf(element: HTMLElement): number {
  return lengthOf(getComputedStyle(element).getPropertyValue("scroll-margin-top"), 0);
}

const topOf = (element: HTMLElement, view: View) =>
  element.getBoundingClientRect().top - view.origin;

/** Where the page stands after a jump to the element. */
function placeOf(scroller: HTMLElement, element: HTMLElement, view: View, offset: Offset): number {
  const clear =
    offset === "scroll-padding" ? paddingOf(scroller, view.height) + marginOf(element) : offset;
  return Math.min(view.max, Math.max(0, topOf(element, view) + view.at - clear));
}

/** Not in a closed details, a hidden tab or the like. */
const isDrawn = (element: HTMLElement | null | undefined): element is HTMLElement =>
  Boolean(element?.getClientRects().length);

function read(
  scroller: HTMLElement,
  ids: readonly string[],
  elements: readonly (HTMLElement | null)[],
  offset: Offset,
): Reading {
  const view = viewOf(scroller);
  const padded = offset === "scroll-padding";
  const clear = Math.min(view.height, padded ? paddingOf(scroller, view.height) : offset);
  const sections = elements.flatMap((element, i) => {
    if (!isDrawn(element)) return [];
    const { top, bottom } = element.getBoundingClientRect();
    return [
      {
        id: ids[i] as string,
        element,
        top: top - view.origin,
        bottom: bottom - view.origin,
        margin: padded ? marginOf(element) : 0,
      },
    ];
  });

  // The last sections may be too short to ever reach the offset. So over the last screen the line goes
  // down to the lower edge, and each has its turn. Rubber banding must not push it further.
  const left = view.max - Math.min(view.max, Math.max(0, view.at));
  const span = Math.min(view.height, view.max);
  const end = span > 0 ? Math.max(0, 1 - left / span) : 0;
  const line = clear + (view.height - clear) * end;

  let active: string | null = null;
  const visible: string[] = [];
  sections.forEach(({ id, element, top, bottom, margin }, i) => {
    // A zoomed page stops a fraction of a pixel short.
    if (top - margin <= line + 1) active = id;
    // A heading stands for the text below it, which goes on to the next one, or to its parent's end.
    const parent = /^H[1-6]$/.test(element.tagName) && element.parentElement;
    const until = parent
      ? (sections[i + 1]?.top ?? parent.getBoundingClientRect().bottom - view.origin)
      : bottom;
    if (top < view.height - 1 && Math.max(bottom, until) > clear + 1) visible.push(id);
  });
  return { active, visible };
}

/** The id in an address's hash. */
function idIn(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

function writeHash(id: string, how: "push" | "replace") {
  if (idIn(location.hash) === id) return;
  const address = `${location.pathname}${location.search}#${encodeURIComponent(id)}`;
  try {
    // Without a state, as when a link is pressed: a router's own would name another visit.
    if (how === "push") history.pushState(null, "", address);
    else history.replaceState(history.state, "", address);
  } catch {
    // Safari allows only so many in a minute, and a sandboxed frame none.
  }
}

/** As the browser does for a link: the next Tab goes on from there, and a screen reader reads on. */
function focusOn(element: HTMLElement) {
  const root = element.getRootNode() as Document | ShadowRoot;
  element.focus({ preventScroll: true });
  if (root.activeElement === element || element.hasAttribute("tabindex")) return;
  element.setAttribute("tabindex", "-1");
  element.focus({ preventScroll: true });
  const leave = () => {
    // Another window came to the front, and the focus will be back.
    if (root.activeElement === element) return;
    element.removeAttribute("tabindex");
    element.removeEventListener("blur", leave);
  };
  element.addEventListener("blur", leave);
}

/** Follows the reader until `stop` is called. `hold` outlives it, since the list may change on the way. */
function watch(
  scroller: HTMLElement,
  ids: readonly string[],
  offset: Offset,
  hold: { current: Hold | null },
  report: (reading: Reading) => void,
) {
  const doc = scroller.ownerDocument;
  const page = scroller === pageOf(doc);
  const root = page ? doc : (scroller.getRootNode() as Document | ShadowRoot);
  const scrolled: EventTarget = page ? doc : scroller;
  let elements: (HTMLElement | null)[] = [];
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = scroller.scrollTop;

  const elementOf = (id: string) => elements[ids.indexOf(id)];

  const sizes =
    typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => later());

  /** Finds the sections. True when they aren't the same as before. */
  const find = () => {
    const now = ids.map((id) => root.getElementById(id));
    if (now.length === elements.length && now.every((element, i) => element === elements[i])) {
      return false;
    }
    for (const element of elements) if (element) sizes?.unobserve(element);
    for (const element of now) if (element) sizes?.observe(element);
    elements = now;
    return true;
  };

  const update = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    const reading = read(scroller, ids, elements, offset);
    if (hold.current && !isDrawn(elementOf(hold.current.id))) hold.current = null;
    report(hold.current ? { ...reading, active: hold.current.id } : reading);
  };
  const later = () => {
    frame ||= requestAnimationFrame(update);
  };
  const release = () => {
    clearTimeout(timer);
    hold.current = null;
    later();
  };

  /** Whether the page stands where a jump to the section ends. */
  const isAt = ({ id, offset }: Hold) => {
    const element = elementOf(id);
    if (!isDrawn(element)) return false;
    const view = viewOf(scroller);
    return Math.abs(view.at - placeOf(scroller, element, view, offset)) <= NEAR;
  };
  const settle = (held: Hold) => {
    const element = elementOf(held.id);
    if (element) held.top = topOf(element, viewOf(scroller));
    hold.current = held;
  };
  const wait = (time: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const held = hold.current;
      if (!held) return;
      // The page may have moved while its events wait behind a long task.
      if (scroller.scrollTop !== last) {
        last = scroller.scrollTop;
        wait(STILL);
      } else if (isAt(held)) settle(held);
      // Something stopped it on the way: a key, a finger, another script.
      else release();
    }, time);
  };
  const start = (held: Hold) => {
    hold.current = held;
    last = scroller.scrollTop;
    wait(START);
    update();
  };

  const onScroll = () => {
    const held = hold.current;
    if (held?.top === undefined) {
      const element = held && elementOf(held.id);
      if (element) {
        const view = viewOf(scroller);
        const goal = placeOf(scroller, element, view, held.offset);
        // Away from the section: that is the reader.
        if (Math.abs(view.at - goal) > Math.abs(last - goal) + NEAR) release();
        else wait(STILL);
      }
      last = scroller.scrollTop;
    } else {
      // By the section and not the page: what loads above it moves the page and not the reader.
      const element = elementOf(held.id);
      const moved = element ? topOf(element, viewOf(scroller)) - held.top : NEAR + 1;
      if (Math.abs(moved) > NEAR) hold.current = null;
    }
    later();
  };
  const onClick = (event: Event) => {
    const { button, metaKey, ctrlKey, shiftKey, altKey } = event as MouseEvent;
    if (button !== 0 || metaKey || ctrlKey || shiftKey || altKey) return;
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href*='#']");
    if (!link?.hash || (link.target && link.target !== "_self")) return;
    if (link.href.split("#")[0] !== location.href.split("#")[0]) return;
    const id = idIn(link.hash);
    // goTo in the link's own onClick comes first.
    if (hold.current?.id === id && hold.current.top === undefined) return;
    if (isDrawn(elementOf(id))) start({ id, offset: "scroll-padding" });
  };
  /** After a load or Back, when the browser has put the reader where the address says. */
  const followHash = () => {
    if (hold.current && hold.current.top === undefined) return;
    const held: Hold = { id: idIn(location.hash), offset: "scroll-padding" };
    if (!isAt(held)) return;
    settle(held);
    later();
  };
  let hashFrame = 0;
  const onHash = () => {
    cancelAnimationFrame(hashFrame);
    hashFrame = requestAnimationFrame(followHash);
  };

  const changes = new MutationObserver(() => {
    if (find()) later();
  });
  changes.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["id"],
  });
  scrolled.addEventListener("scroll", onScroll, { passive: true });
  root.addEventListener("click", onClick);
  window.addEventListener("resize", later);
  window.addEventListener("hashchange", onHash);

  sizes?.observe(scroller);
  if (page) sizes?.observe(doc.body);
  find();
  if (hold.current) {
    if (hold.current.top === undefined) wait(START);
  } else followHash();
  update();

  return {
    goTo(id: string, { smooth, hash }: GoTo) {
      const element = elementOf(id);
      if (!isDrawn(element)) return;
      if (hash !== false) writeHash(id, hash ?? "push");
      focusOn(element);
      const top = placeOf(scroller, element, viewOf(scroller), offset);
      start({ id, offset });
      // Not "auto", which would leave it to the page's scroll-behavior.
      scroller.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    },
    stop() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(hashFrame);
      clearTimeout(timer);
      sizes?.disconnect();
      changes.disconnect();
      scrolled.removeEventListener("scroll", onScroll);
      root.removeEventListener("click", onClick);
      window.removeEventListener("resize", later);
      window.removeEventListener("hashchange", onHash);
    },
  };
}

/**
 * Tells which of a page's sections the reader is in, for a list of links that follows along. The last
 * sections get their turn even when they are too short to reach the top, and one that was chosen by a
 * link or by `goTo` stays active until the reader scrolls away from it.
 */
export function useScrollSpy(options: UseScrollSpyOptions): UseScrollSpyReturn {
  const { ids, offset = "scroll-padding", target, hash = "push" } = options;
  const reduced = useReducedMotion();
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [reading, setReading] = useState(NOTHING);
  const watcher = useRef<ReturnType<typeof watch> | null>(null);
  const hold = useRef<Hold | null>(null);
  const goToOptions = useRef<GoTo>({ smooth: false, hash });

  // Most callers write the list anew in each render: only other ids are another list.
  const key = JSON.stringify(ids);
  const list = useMemo(() => JSON.parse(key) as string[], [key]);

  const look = () => {
    setScroller(target ? target.current : pageOf(document));
  };
  // After every render, since only that finds an element that came later or was replaced. And once more
  // in an effect: the ref of an element around this component is still empty in the first.
  useBrowserLayoutEffect(look);
  // eslint-disable-next-line -- only an effect knows it
  useEffect(look);

  useBrowserLayoutEffect(() => {
    goToOptions.current = { smooth: !reduced, hash };
  }, [reduced, hash]);

  // Before the first paint, or the mark would be seen to come.
  useBrowserLayoutEffect(() => {
    if (!scroller) {
      setReading(NOTHING);
      return;
    }
    let last = "";
    const watching = watch(scroller, list, offset, hold, (next) => {
      // Compared here and not in the state, or React would render to find that nothing changed.
      const now = JSON.stringify(next);
      if (now !== last) setReading(next);
      last = now;
    });
    watcher.current = watching;
    return () => {
      watcher.current = null;
      watching.stop();
    };
  }, [scroller, list, offset]);

  const goTo = useCallback((id: string) => watcher.current?.goTo(id, goToOptions.current), []);

  return { ...reading, goTo };
}
