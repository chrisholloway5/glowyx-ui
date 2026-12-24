"use client";

import { type DOMAttributes, type RefObject, useCallback, useMemo, useRef } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseClickOutsideOptions {
  /** Default `true`. */
  enabled?: boolean | undefined;
  /** Calls also when the keyboard focus leaves for something outside. Default `false`. */
  focus?: boolean | undefined;
  /** A selector of things outside that don't count, such as `"[data-slot=toast]"`. */
  ignore?: string | undefined;
}

type Inside = RefObject<Element | null>;

interface Press {
  start: PointerEvent;
  outside: boolean;
  /** Set once it is lifted, while the click is on its way. */
  end?: PointerEvent | undefined;
  /** The focus that this press took outside. */
  focused?: FocusEvent | undefined;
}

/** How far a finger may slip, in px. */
const SLIP = 10;

/** How long to wait for the click after a press, in milliseconds. A phone sends none for plain text. */
const LATE_CLICK = 100;

/** Whether a press fell on the scrollbar of what it hit. */
function isOnScrollbar({ target, clientX, clientY }: PointerEvent): boolean {
  const box = target as HTMLElement | null;
  if (!box?.clientWidth || !box.clientHeight) return false;
  if (box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth) return false;
  const root = box === box.ownerDocument.documentElement;
  const { left, top, width, height } = box.getBoundingClientRect();
  // A scaled box is measured in its own px.
  const x = root ? clientX : ((clientX - left) * box.offsetWidth) / width - box.clientLeft;
  const y = root ? clientY : ((clientY - top) * box.offsetHeight) / height - box.clientTop;
  return x < 0 || y < 0 || x >= box.clientWidth || y >= box.clientHeight;
}

/** The focused element, also inside web components. */
function focusedIn(page: Document): Element | null {
  let element = page.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
}

/** An element and all around it, out of shadow roots too. */
function pathOf(element: EventTarget | null): EventTarget[] {
  const path: EventTarget[] = [];
  let node = element as Node | null;
  while (node) {
    path.push(node);
    node = node.parentNode ?? (node as ShadowRoot).host ?? null;
  }
  return path;
}

/**
 * Calls `onOutside` when somebody presses outside an element. Scrolling, selecting text from inside
 * and dragging a scrollbar are no presses.
 *
 * Give all that counts as inside, the button that opens it too. Spread the result on the outermost
 * element when popups open from inside, such as a Select's: they stand elsewhere in the page, and
 * count as inside then. A press outside may never be the only way to close something.
 */
export function useClickOutside(
  ref: Inside | readonly Inside[],
  onOutside: (event: PointerEvent | FocusEvent) => void,
  { enabled = true, focus = false, ignore }: UseClickOutsideOptions = {},
): Required<Pick<DOMAttributes<Element>, "onPointerDownCapture" | "onFocusCapture">> {
  const refs: readonly Inside[] = "current" in ref ? [ref] : ref;
  /** The events that React brought here from inside, also from a popup elsewhere in the page. */
  const passed = useRef(new WeakSet<Event>());
  const insideProps = useMemo(() => {
    const pass = (event: { nativeEvent: Event }) => {
      passed.current.add(event.nativeEvent);
    };
    return { onPointerDownCapture: pass, onFocusCapture: pass };
  }, []);

  const call = useStableCallback(onOutside);
  const watchesFocus = useStableCallback(() => focus);
  const isInside = useStableCallback((path: readonly EventTarget[]) =>
    refs.some(({ current }) => current !== null && path.includes(current)),
  );
  /** Not while there is nothing to be outside of. */
  const isOutside = useStableCallback(
    (path: readonly EventTarget[]) =>
      refs.some(({ current }) => current !== null) &&
      !isInside(path) &&
      !(ignore && path.some((node) => (node as Partial<Element>).matches?.(ignore))),
  );

  const attach = useCallback(
    (page: Document) => {
      const view = page.defaultView;
      const stop = new AbortController();
      let press: Press | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let blurTimer: ReturnType<typeof setTimeout> | undefined;
      let tabbed = false;
      let focusInside = isInside(pathOf(focusedIn(page)));

      function leave(event: FocusEvent): void {
        const left = focusInside || isInside(pathOf(event.relatedTarget));
        focusInside = false;
        if (left && watchesFocus()) call(event);
      }

      /** The press is over. `counts` is false for one that became something else. */
      function finish(counts: boolean): void {
        clearTimeout(timer);
        const last = press;
        press = undefined;
        if (!last) return;
        if (counts && last.outside && !passed.current.has(last.start)) {
          focusInside &&= !last.focused;
          call(last.end ?? last.start);
        } else if (last.focused) {
          leave(last.focused);
        }
      }

      // On the way down, before anybody can stop the event or take the pressed element away.
      const listen = <K extends keyof DocumentEventMap>(
        type: K,
        listener: (event: DocumentEventMap[K]) => void,
      ) => page.addEventListener(type, listener, { capture: true, signal: stop.signal });

      listen("pointerdown", (event) => {
        // The one before, whose click never came.
        if (press?.end) finish(true);
        // A second finger makes it a gesture. Compared with false, as events made by tests may lack it.
        if (event.isPrimary === false) return finish(false);
        press = {
          start: event,
          outside: isOutside(event.composedPath()) && !isOnScrollbar(event),
        };
      });
      listen("pointerup", (event) => {
        if (!press || press.end || event.pointerId !== press.start.pointerId) return;
        const { clientX, clientY } = press.start;
        const slipped = Math.hypot(event.clientX - clientX, event.clientY - clientY) >= SLIP;
        if (slipped || !isOutside(event.composedPath())) return finish(false);
        press.end = event;
        // What closes now may move the page, and the click would miss the button it was meant for.
        timer = setTimeout(finish, LATE_CLICK, true);
      });
      listen("pointercancel", () => finish(false));
      for (const type of ["click", "auxclick"] as const) {
        listen(type, () => {
          if (press?.end) finish(true);
        });
      }
      // On a Mac the menu takes the rest of the press.
      listen("contextmenu", () => finish(true));

      // On the way up, when React has told insideProps.
      page.addEventListener(
        "focusin",
        (event) => {
          const path = event.composedPath();
          if (isInside(path) || passed.current.has(event)) focusInside = true;
          else if (!isOutside(path)) return;
          // One press is one call: it takes the focus along.
          else if (press) press.focused = event;
          else leave(event);
        },
        { signal: stop.signal },
      );

      listen("keydown", (event) => {
        if (event.key !== "Tab") return;
        tabbed = true;
        setTimeout(() => {
          tabbed = false;
        });
      });
      // A press into a frame is only seen by the frame, which takes the window's focus.
      view?.addEventListener(
        "blur",
        (event) => {
          const byKeyboard = tabbed;
          clearTimeout(blurTimer);
          // Firefox names the frame a moment later.
          blurTimer = setTimeout(() => {
            const frame = focusedIn(page);
            if (frame?.localName !== "iframe") return;
            const path = pathOf(frame);
            if (isInside(path)) focusInside = true;
            else if (!isOutside(path)) return;
            else if (byKeyboard) leave(event);
            else {
              focusInside = false;
              call(event);
            }
          });
        },
        { signal: stop.signal },
      );

      return () => {
        clearTimeout(timer);
        clearTimeout(blurTimer);
        stop.abort();
      };
    },
    [call, isInside, isOutside, watchesFocus],
  );

  const page = {
    get current() {
      if (!enabled) return null;
      return refs.find(({ current }) => current)?.current?.ownerDocument ?? document;
    },
  };
  // useAttach only hands on what it is given, so this may be the document.
  useAttach(
    page as unknown as RefObject<Element | null>,
    attach as unknown as (e: Element) => () => void,
  );

  return insideProps;
}
