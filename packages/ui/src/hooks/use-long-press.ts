"use client";

import { type HTMLAttributes, useEffect, useRef } from "react";

export interface UseLongPressOptions {
  /** How long to hold, in milliseconds. Default `500`. */
  delay?: number | undefined;
  /** How far the finger may move meanwhile, in px. Default `10`. */
  tolerance?: number | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
  /** Called when the press begins, to show that something is coming. */
  onStart?: ((event: PointerEvent) => void) | undefined;
  /** Called when the press ends before its time, a short one too. */
  onCancel?: (() => void) | undefined;
}

export type UseLongPressReturn = Pick<HTMLAttributes<HTMLElement>, "onPointerDown" | "style">;

/** Presses that an element further inside has taken. */
const taken = new WeakSet<Event>();

/** How long after letting go the click or the menu of the same press may come, in milliseconds. */
const LATE = 100;

/** Here holding marks text or moves a value. */
const OWN_HOLD = 'input,textarea,select,[contenteditable]:not([contenteditable="false"])';

/**
 * Calls `onLongPress` when somebody holds an element down. Spread the result on the element. A short
 * press reaches your own `onClick` as always, and after a long one that click doesn't come.
 *
 * Holding can't be found by looking, and not everybody can do it: there must be a plain way, too.
 */
export function useLongPress(
  onLongPress: (event: PointerEvent) => void,
  options: UseLongPressOptions = {},
): UseLongPressReturn {
  const { enabled = true } = options;
  const latest = useRef({ ...options, onLongPress });
  /** Ends the press that is going on. `true` says so to `onCancel`. */
  const end = useRef<((say: boolean) => void) | undefined>(undefined);

  useEffect(() => {
    latest.current = { ...options, onLongPress };
    if (!enabled) end.current?.(true);
  });
  useEffect(() => () => end.current?.(false), []);

  if (!enabled) return {};

  const start = (element: HTMLElement, down: PointerEvent) => {
    const view = element.ownerDocument.defaultView ?? window;
    const { delay = 500, tolerance = 10, onStart } = latest.current;
    const { pointerId, clientX, clientY } = down;
    const isTouch = down.pointerType !== "mouse";
    const stop = new AbortController();
    let waiting = true;
    /** Whether the click that comes with letting go is swallowed. */
    let swallow = false;

    const listen = <K extends keyof WindowEventMap>(
      type: K,
      listener: (event: WindowEventMap[K]) => void,
    ) => view.addEventListener(type, listener, { capture: true, signal: stop.signal });

    const finish = (say: boolean) => {
      clearTimeout(timer);
      if (end.current === finish) end.current = undefined;
      const was = waiting;
      waiting = false;
      if (was && say) latest.current.onCancel?.();
    };
    /** For what has become something else, so that its click is none of ours. */
    const drop = () => {
      finish(true);
      if (!swallow) stop.abort();
    };

    const timer = setTimeout(() => {
      if (!element.isConnected) {
        drop();
        return;
      }
      swallow = true;
      finish(false);
      latest.current.onLongPress(down);
    }, delay);
    end.current = (say) => {
      finish(say);
      if (!swallow) stop.abort();
    };

    listen("pointermove", (event) => {
      if (!waiting || event.pointerId !== pointerId) return;
      const far = Math.hypot(event.clientX - clientX, event.clientY - clientY) > tolerance;
      // Another button came down as well, or this one was let go where nobody saw it.
      if (far || (!isTouch && event.buttons !== 1)) drop();
    });
    listen("pointerup", (event) => {
      if (event.pointerId !== pointerId) return;
      finish(true);
      // The click comes after this, and on Windows a finger's menu does.
      setTimeout(() => stop.abort(), LATE);
    });
    listen("pointercancel", (event) => {
      if (event.pointerId !== pointerId) return;
      finish(true);
      stop.abort();
    });
    listen("pointerdown", (event) => {
      if (event === down) return;
      finish(true);
      // The same one again, whose end nobody saw. Its click is a new one.
      if (event.isPrimary || event.pointerId === pointerId || !swallow) stop.abort();
    });
    listen("blur", (event) => {
      if (event.target === event.currentTarget) drop();
    });
    listen("keydown", (event) => {
      if (!waiting || event.key !== "Escape" || event.isComposing) return;
      // It calls off the press, click and all, and not the dialog around it.
      event.preventDefault();
      event.stopPropagation();
      swallow = true;
      finish(true);
    });
    listen("click", (event) => {
      // Without a count it comes from the keyboard or a script.
      if (!swallow || event.detail === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stop.abort();
    });
    if (isTouch) {
      // The phone's own answers to a long press. Both would end this one.
      for (const type of ["contextmenu", "dragstart"] as const) {
        listen(type, (event) => {
          event.preventDefault();
          event.stopPropagation();
        });
      }
    }

    onStart?.(down);
  };

  return {
    onPointerDown: (event) => {
      const down = event.nativeEvent;
      if (event.button !== 0 || event.isPrimary === false || taken.has(down)) return;
      // With these a link opens elsewhere and a list marks more, and Ctrl is the menu on a Mac.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const pressed = event.target as Element;
      // A dialog that was opened from here is React's child, but not inside.
      if (pressed.closest(OWN_HOLD) || !event.currentTarget.contains(pressed)) return;
      taken.add(down);
      end.current?.(true);
      start(event.currentTarget, down);
    },
    style: { userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" },
  };
}
