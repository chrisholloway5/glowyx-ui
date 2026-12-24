"use client";

import { type RefObject, useCallback, useInsertionEffect, useRef } from "react";
import { isFocusable, tabbableIn } from "../lib/tabbable.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseFocusTrapOptions {
  /** Whether it holds the focus now. Default `true`, for an element that is there only while open. */
  enabled?: boolean | undefined;
  /**
   * What takes the focus at the start. By default what has `autoFocus`, else the first thing inside
   * that Tab reaches, else the element itself. `false` leaves the focus to you.
   */
  initialFocus?: RefObject<HTMLElement | null> | false | undefined;
  /**
   * What gets the focus at the end. `true`, the default, gives it back to what had it before, or, if
   * that is gone, to the nearest part around it. `false` leaves the focus to you.
   */
  returnFocus?: RefObject<HTMLElement | null> | boolean | undefined;
  /** A selector for parts of the page that stay usable, such as `"[data-help]"`. */
  keep?: string | undefined;
}

interface Trap {
  element: HTMLElement;
  keep: string | undefined;
  /** What was in the page when it began. What comes later, such as a Select's list, stays usable. */
  known: WeakSet<Element>;
  /** Where the focus came from: what had it, and what stands around that, the nearest first. */
  openers: Element[];
  around: Element[];
  /** The trap it stood on when it ended. */
  below?: Trap | undefined;
}

interface Page {
  /** The newest comes last, and it alone counts. */
  traps: Trap[];
  /** What we made inert, and nobody else had before. */
  inert: Set<Element>;
  observer: MutationObserver;
}

/** What is said aloud must not be inert, or a screen reader keeps silent. Toasts are in one of them. */
const LIVE = '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"],output';
/** The popups of this library, wherever they are put. */
const PORTAL = "[data-base-ui-portal]";

const pages = new WeakMap<Document, Page>();

/** Everything around a node, out of shadow roots too, up to the body and without it. */
function aroundOf(node: Node): (Element | ShadowRoot)[] {
  const found: (Element | ShadowRoot)[] = [];
  const { body } = node.ownerDocument as Document;
  let at: Node | null = node.parentNode ?? (node as ShadowRoot).host ?? null;
  while (at && at !== body && at.nodeType !== Node.DOCUMENT_NODE) {
    found.push(at as Element | ShadowRoot);
    at = at.parentNode ?? (at as ShadowRoot).host ?? null;
  }
  return found;
}

const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE;

/** Makes inert what the newest trap wants, and gives back what no trap wants any more. */
function update(document: Document, page: Page): void {
  const trap = page.traps.at(-1);
  const wanted = new Set<Element>();
  page.observer.disconnect();
  if (trap) {
    const { element, keep, known } = trap;
    const kept = new Set<Node>([
      element,
      ...document.querySelectorAll(keep ? `${LIVE},${keep}` : LIVE),
    ]);
    const own = new Set<Node>(aroundOf(element));
    // What leads to one of them can't be inert as a whole. Its other parts can.
    const way = new Set<Node>([...kept].flatMap(aroundOf));
    const go = (parent: Element | ShadowRoot) => {
      for (const child of parent.children) {
        const isNew = !known.has(child) && (parent === document.body || child.matches(PORTAL));
        if (!own.has(child) && (isNew || kept.has(child))) continue;
        if (way.has(child)) {
          go(child);
          if (child.shadowRoot && way.has(child.shadowRoot)) go(child.shadowRoot);
        } else wanted.add(child);
      }
    };
    go(document.body);
    // React may put other parts beside the way, as when a list has loaded. Not at the body, where
    // what comes is a popup.
    for (const part of aroundOf(element)) page.observer.observe(part, { childList: true });
  }
  for (const element of page.inert) {
    if (wanted.has(element)) continue;
    element.removeAttribute("inert");
    page.inert.delete(element);
  }
  for (const element of wanted) {
    if (element.hasAttribute("inert")) continue;
    element.setAttribute("inert", "");
    page.inert.add(element);
  }
}

function pageOf(document: Document): Page {
  let page = pages.get(document);
  if (!page) {
    const made: Page = {
      traps: [],
      inert: new Set(),
      observer: new MutationObserver(() => update(document, made)),
    };
    page = made;
    pages.set(document, page);
  }
  return page;
}

/** What has the focus, in shadow roots too. `null` when it is nowhere. */
function focusedIn(document: Document): Element | null {
  let { activeElement } = document;
  while (activeElement?.shadowRoot?.activeElement) {
    activeElement = activeElement.shadowRoot.activeElement;
  }
  return activeElement === document.body ? null : activeElement;
}

const holds = (element: Element, node: Element | null) =>
  node !== null && (node === element || aroundOf(node).includes(element));

/** Gives the focus back when a trap has ended, unless somebody has put it somewhere by now. */
function giveBack(trap: Trap): void {
  const { element } = trap;
  const document = element.ownerDocument;
  const openers: Element[] = [];
  const around: Element[] = [];
  // Those it stood on may have ended with it. Then it goes back to where the first of them came from.
  for (let at: Trap | undefined = trap; at; at = at.below) {
    if (at !== trap && pages.get(document)?.traps.includes(at)) break;
    openers.push(...at.openers);
    around.push(...at.around);
  }
  const focused = focusedIn(document);
  if (focused && (openers.length === 0 || !holds(element, focused))) return;
  let to = openers.find(isFocusable);
  for (const part of around) {
    if (to) break;
    if (part.isConnected) to = isFocusable(part) ? part : tabbableIn(part)[0];
  }
  (to as HTMLElement | undefined)?.focus({ preventScroll: true });
}

/**
 * Keeps the focus in the element while it is there: the rest of the page is inert, so it can't be
 * focused, pressed or read, as beside a modal `<dialog>`. Afterwards the focus goes back.
 *
 * For something modal that Dialog, Drawer and Alert Dialog can't be. Give the element a role, a name
 * and `aria-modal`, and always a way out, by Escape and by a button.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  { enabled = true, initialFocus, returnFocus = true, keep }: UseFocusTrapOptions = {},
): void {
  const running = useRef<Trap | null>(null);
  const opener = useRef<Element | null>(null);

  // At this point of a commit the new elements are there and none has taken the focus by autoFocus.
  // No dependencies on purpose: the element may come with any render.
  useInsertionEffect(() => {
    if (!running.current) opener.current = focusedIn(ref.current?.ownerDocument ?? document);
  });

  const begin = useStableCallback((element: HTMLElement, trap: Trap) => {
    const focused = focusedIn(element.ownerDocument);
    const wanted = initialFocus ? initialFocus.current : null;
    if (initialFocus === false) return;
    if (wanted && isFocusable(wanted)) wanted.focus();
    else if (!holds(element, focused) || focused === element) {
      const [first] = tabbableIn(element);
      const marked = [...element.querySelectorAll<HTMLElement>("[autofocus]")].find(isFocusable);
      (marked ?? first ?? trap.element).focus();
    }
  });
  const end = useStableCallback((trap: Trap) => {
    if (returnFocus === false) {
      trap.openers = [];
      trap.around = [];
    } else if (returnFocus !== true && returnFocus.current) {
      trap.openers.unshift(returnFocus.current);
    }
  });

  const attach = useCallback(
    (element: HTMLElement) => {
      const document = element.ownerDocument;
      const page = pageOf(document);
      const from = opener.current;
      const outside = from && !holds(element, from) ? from : null;
      const trap: Trap = {
        element,
        keep,
        known: new WeakSet([...document.body.children, ...document.querySelectorAll(PORTAL)]),
        openers: outside ? [outside] : [],
        // What stands around the element helps when the opener went as it came: a button that turns
        // into a panel.
        around: [...(outside ? aroundOf(outside) : []), ...aroundOf(element)].filter(isElement),
      };
      // So that a press on plain text leaves the focus in here, and Escape is still heard.
      const bare = !element.hasAttribute("tabindex");
      if (bare) element.tabIndex = -1;

      // Effects run from the inside out, so one inside this one may be there first.
      const inner = page.traps.findIndex((other) => holds(element, other.element));
      page.traps.splice(inner < 0 ? page.traps.length : inner, 0, trap);
      const again = running.current !== null;
      running.current = trap;
      update(document, page);
      if (page.traps.at(-1) === trap && !(again && holds(element, focusedIn(document)))) {
        begin(element, trap);
      }

      return () => {
        const place = page.traps.indexOf(trap);
        page.traps.splice(place, 1);
        update(document, page);
        if (bare) element.removeAttribute("tabindex");
        end(trap);
        trap.below = page.traps[place - 1];
        // Still under another: that one gives the focus back for both.
        const above = page.traps[place];
        if (above) {
          above.openers.push(...trap.openers);
          above.around.push(...trap.around);
        }
        // Once React is done, which else puts the focus back to where it was. By then the same trap
        // may have begun again, as in StrictMode.
        queueMicrotask(() => {
          if (running.current !== trap) return;
          running.current = null;
          if (!above) giveBack(trap);
        });
      };
    },
    [keep, begin, end],
  );

  const target = {
    get current() {
      return enabled ? ref.current : null;
    },
  };
  useAttach(target as RefObject<HTMLElement | null>, attach);
}
