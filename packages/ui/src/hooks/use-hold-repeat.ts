"use client";

import {
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseHoldRepeatOptions {
  /** How long the button must be held before it starts repeating, in milliseconds. Default `400`. */
  delay?: number | undefined;
  /** The first pause between two runs, in milliseconds. Each one after it is shorter. Default `120`. */
  every?: number | undefined;
  /** The shortest pause between two runs, in milliseconds. Default `30`. */
  fastest?: number | undefined;
  /** Nothing runs, and a press that is going on ends at once. Default `false`. */
  disabled?: boolean | undefined;
}

export type UseHoldRepeatReturn = Pick<
  HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onClick" | "onContextMenu" | "style"
>;

/** How far the pointer may stray from the button while it is held, in pixels. */
const ROOM = 10;

/** How long after letting go a finger's menu may still come, in ms. */
const LATE = 100;

/** Keeps a phone from answering a hold with its own menu, and from marking the text. */
const STYLE: NonNullable<HTMLAttributes<HTMLElement>["style"]> = {
  touchAction: "manipulation",
  userSelect: "none",
  WebkitTouchCallout: "none",
};

/**
 * Runs `action` once for a press, and again and again while the button is held: slowly at first, and
 * then faster, as the arrows of a number field do. Spread the result on a `button`. A press is its
 * click, so Enter, Space and a screen reader work too.
 *
 * `action` gets how often it has run in this press, from 1, and ends the repeating with `false`.
 */
export function useHoldRepeat(
  action: (count: number) => unknown,
  options: UseHoldRepeatOptions = {},
): UseHoldRepeatReturn {
  const { disabled = false } = options;
  const latest = useRef(options);
  const run = useStableCallback(action);
  /** Ends the press that is going on, and takes its listeners off. */
  const end = useRef<(() => void) | undefined>(undefined);
  /** Whether a finger holds it, or a pen. */
  const isTouched = useRef(false);
  /** Whether the press has run already, so that the click after it isn't one more. */
  const repeated = useRef(false);

  useEffect(() => {
    latest.current = options;
    if (disabled) end.current?.();
  });
  useEffect(() => () => end.current?.(), []);

  const start = useCallback(
    (element: HTMLElement, down: PointerEvent) => {
      const view = element.ownerDocument.defaultView ?? window;
      const doc = element.ownerDocument;
      const { delay = 400, every = 120, fastest = 30 } = latest.current;
      const { pointerId } = down;
      const stop = new AbortController();
      let count = 0;
      let pause = every;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let late: ReturnType<typeof setTimeout> | undefined;

      const listen = <K extends keyof WindowEventMap>(
        type: K,
        listener: (event: WindowEventMap[K]) => void,
      ) => view.addEventListener(type, listener, { capture: true, signal: stop.signal });

      /** Stops the running, and leaves the press in place until it is dropped. */
      function finish() {
        clearTimeout(timer);
        clearTimeout(late);
      }
      function drop() {
        finish();
        stop.abort();
        if (end.current === drop) {
          end.current = undefined;
          isTouched.current = false;
        }
      }
      function step() {
        // The button may have been taken out of the page while it was held.
        if (!element.isConnected) {
          drop();
          return;
        }
        count += 1;
        repeated.current = true;
        let result: unknown;
        try {
          result = run(count);
        } catch (error) {
          drop();
          throw error;
        }
        // The button is still held: the press goes on, but for the repeating.
        if (result === false) return;
        timer = setTimeout(step, pause);
        pause = Math.max(fastest, pause * 0.9);
      }

      end.current = drop;
      isTouched.current = down.pointerType !== "mouse";

      listen("pointerup", (event) => {
        if (event.pointerId !== pointerId) return;
        finish();
        // On Windows a finger's menu comes only now.
        late = setTimeout(drop, LATE);
      });
      listen("pointercancel", (event) => {
        if (event.pointerId !== pointerId) return;
        drop();
      });
      listen("pointermove", (event) => {
        if (event.pointerId !== pointerId) return;
        const box = element.getBoundingClientRect();
        const out =
          // Let go where the page didn't hear of it, such as in an alert, or with another button held.
          !(event.buttons & 1) ||
          event.clientX < box.left - ROOM ||
          event.clientX > box.right + ROOM ||
          event.clientY < box.top - ROOM ||
          event.clientY > box.bottom + ROOM;
        if (out) drop();
      });
      listen("blur", (event) => {
        // On its way down, that of a field passes here too, which loses the focus to the button.
        if (event.target === event.currentTarget) drop();
      });
      // The page fires this at the document, not at the window.
      doc.addEventListener(
        "visibilitychange",
        () => {
          if (doc.hidden) drop();
        },
        { capture: true, signal: stop.signal },
      );

      timer = setTimeout(step, delay);
    },
    [run],
  );

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const down = event.nativeEvent;
      // Only the main button. With Ctrl on a Mac the menu comes instead.
      if (event.button !== 0 || event.ctrlKey || !event.isPrimary || latest.current.disabled)
        return;
      end.current?.();
      repeated.current = false;
      start(event.currentTarget, down);
    },
    [start],
  );

  const onClick = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      // The click of a hold comes after its runs. One of the keyboard has no count.
      if (event.detail !== 0 && repeated.current) repeated.current = false;
      else if (!latest.current.disabled) run(1);
    },
    [run],
  );

  const onContextMenu = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    // A finger's menu is held back while a finger holds. The right button keeps its own, and the page
    // doesn't hear what is let go while that is open.
    if (isTouched.current) event.preventDefault();
    else end.current?.();
  }, []);

  return { onPointerDown, onClick, onContextMenu, style: STYLE };
}
