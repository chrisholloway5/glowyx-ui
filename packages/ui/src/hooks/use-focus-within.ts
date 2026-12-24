"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseFocusWithinOptions {
  /** Called when the focus comes in from outside. */
  onEnter?: ((event: FocusEvent) => void) | undefined;
  /**
   * Called when the focus has gone to something outside, or nowhere. With `null` when the element that
   * had it was taken away or switched off, for which browsers have no event.
   */
  onLeave?: ((event: FocusEvent | null) => void) | undefined;
  /**
   * Counts only focus that shows its ring: the keyboard's, and any in a text field. Default `false`.
   */
  visible?: boolean | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
}

/**
 * How long the focus may be nowhere, in milliseconds: a popup that closes hands it back a moment
 * later, and a pressed label passes it on with the click.
 */
const SETTLE = 50;

/** Whether a node is an element or inside it, also through shadow roots. */
function holds(area: Element, node: Node | null): boolean {
  for (let at = node; at; at = at.parentNode ?? (at as ShadowRoot).host ?? null) {
    if (at === area) return true;
  }
  return false;
}

/** Whether a node is inside, or in a popup that something inside says is its own. */
function belongs(area: Element, node: Element): boolean {
  if (holds(area, node)) return true;
  const page = area.ownerDocument;
  // Of an element that isn't in the page, the root is a plain one.
  const root = area.getRootNode() as Partial<Document | ShadowRoot>;
  const areas = [area];
  // The list grows on the way: a Select in a Popover has a popup of its own.
  for (const from of areas) {
    for (const control of [from, ...from.querySelectorAll("[aria-controls]")]) {
      for (const id of control.getAttribute("aria-controls")?.split(/\s+/) ?? []) {
        const popup = (id && (page.getElementById(id) ?? root.getElementById?.(id))) || null;
        if (!popup || areas.includes(popup)) continue;
        // The focus may be on the frame around a list. A frame around everything is none.
        if (holds(popup, node) || (holds(node, popup) && !holds(node, area))) return true;
        areas.push(popup);
      }
    }
  }
  return false;
}

/** The focused element, also inside web components. `null` when nothing has the focus. */
function focusedIn(page: Document): Element | null {
  let element = page.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element === page.body || element === page.documentElement ? null : element;
}

function showsRing(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    // An old browser doesn't know it.
    return true;
  }
}

/**
 * Whether the focus is anywhere inside an element. A step from one field to the next inside it is no
 * leaving, and neither is another window or tab, nor a popup that belongs to something inside.
 *
 * For the look alone, `focus-within:` in CSS does.
 */
export function useFocusWithin(
  ref: RefObject<Element | null>,
  { onEnter, onLeave, visible = false, enabled = true }: UseFocusWithinOptions = {},
): boolean {
  const [within, setWithin] = useState(false);
  const enter = useStableCallback(onEnter);
  const leave = useStableCallback(onLeave);
  const isEnabled = useStableCallback(() => enabled);
  const mounted = useRef(false);

  // Before useAttach, whose clean-up asks for it.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const attach = useCallback(
    (area: Element) => {
      const page = area.ownerDocument;
      const view = page.defaultView ?? window;
      const stop = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let pressed = false;
      /** The event that sent the focus nowhere, until it is clear whether it stays there. */
      let lost: FocusEvent | null = null;

      /** The last element that counted. */
      let known: Element | null = null;

      const counts = (element: Element | null) => {
        // A popup that is fading out no longer belongs to its trigger, but still has the focus.
        if (element === null || element === known) return element !== null;
        const yes = belongs(area, element) && (!visible || showsRing(element));
        known = yes ? element : null;
        return yes;
      };

      let inside = counts(focusedIn(page));
      setWithin(inside);

      const change = (next: boolean, event: FocusEvent | null) => {
        clearTimeout(timer);
        timer = undefined;
        lost = null;
        if (next === inside) return;
        inside = next;
        setWithin(next);
        if (!next) {
          known = null;
          watcher.disconnect();
          leave(event);
          return;
        }
        watch();
        if (event) enter(event);
      };

      const settle = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          // The click is still to come.
          if (!pressed) change(counts(focusedIn(page)), lost);
        }, SETTLE);
      };

      // An element that is taken away or switched off loses the focus without an event.
      // In a page that changes all the time, a new wait for each change would never end.
      const watcher = new MutationObserver(() => {
        if (timer === undefined) settle();
      });
      const watch = () => {
        for (const root of roots) {
          watcher.observe(root, {
            attributeFilter: ["disabled", "hidden", "inert"],
            childList: true,
            subtree: true,
          });
        }
      };

      const listen = (target: EventTarget, type: string, listener: (event: Event) => void) =>
        target.addEventListener(type, listener, { capture: true, signal: stop.signal });

      // A step between two elements of one shadow root isn't heard outside it.
      const roots: Node[] = [];
      for (let at: Node | null = area; at; at = (at as ShadowRoot).host ?? null) {
        at = at.getRootNode();
        roots.push(at);
      }
      for (const root of roots) {
        listen(root, "focusin", (event) => {
          change(counts(event.composedPath()[0] as Element), event as FocusEvent);
        });
        listen(root, "focusout", (event) => {
          if (!inside || (event as FocusEvent).relatedTarget) return;
          // Nowhere, or into another window: the page knows in a moment.
          lost = event as FocusEvent;
          settle();
        });
      }
      // A frame that takes the focus, or gives it back, only tells the window.
      for (const type of ["blur", "focus"]) {
        listen(view, type, (event) => {
          if (event.target !== event.currentTarget) return;
          lost ??= event as FocusEvent;
          settle();
        });
      }
      listen(view, "pointerdown", () => {
        pressed = true;
      });
      for (const type of ["pointerup", "pointercancel"]) {
        listen(view, type, () => {
          pressed = false;
          if (inside) settle();
        });
      }

      if (inside) watch();
      return () => {
        stop.abort();
        clearTimeout(timer);
        watcher.disconnect();
        setWithin(false);
        // The whole element went, and the component is still there.
        if (inside && mounted.current && isEnabled() && !area.isConnected) leave(null);
      };
    },
    [visible, enter, leave, isEnabled],
  );

  const target = {
    get current() {
      return enabled ? ref.current : null;
    },
  };
  useAttach(target, attach);

  return within;
}
