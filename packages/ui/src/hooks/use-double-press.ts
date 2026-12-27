"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

/** A press by the pointer or by a key. */
export type DoublePressEvent = MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>;

export interface UseDoublePressOptions {
  /** One press. Without `wait` it is called at once, also for the first of two. */
  onPress?: ((event: DoublePressEvent) => void) | undefined;
  /** Two presses, or Shift+Enter. */
  onDouble: (event: DoublePressEvent) => void;
  /** Holds `onPress` back until no second press can follow. Default `false`. */
  wait?: boolean | undefined;
  /** The most time between two presses, in milliseconds. Default `300`. */
  within?: number | undefined;
  /** The most room between two presses, in px. Default `24`. */
  distance?: number | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export interface UseDoublePressReturn {
  onClick: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  /** Keeps a finger from enlarging the page and a mouse from marking text. */
  style: CSSProperties;
}

/** A press that moves further than this is a drag, in px. */
const DRAG = 10;

/** Elements that send a click for Enter by themselves. */
const CLICKS = "button,a[href],area[href],summary,input,select,textarea";
/** What a press inside the element belongs to. A label clicks its field as well. */
const OWN = `${CLICKS},label,[role=button],[role=link],[role=checkbox],[role=switch],[contenteditable]`;

/** Whether a press is on the element itself, and not on a control inside it or in a dialog opened from it. */
function isOurs({ target, currentTarget }: DoublePressEvent): boolean {
  if (!currentTarget.contains(target as Node)) return false;
  const control = (target as Element).closest(OWN);
  return !control || control === currentTarget || !currentTarget.contains(control);
}

const STYLE: CSSProperties = {
  touchAction: "manipulation",
  userSelect: "none",
  WebkitUserSelect: "none",
};

/**
 * Tells one press from two, by mouse, pen and finger. Spread the result on the element. A click from
 * the keyboard is one press, and Shift+Enter is two.
 *
 * Nobody finds two presses by looking: whatever they do must be in a button or a menu as well.
 */
export function useDoublePress(options: UseDoublePressOptions): UseDoublePressReturn {
  const latest = useRef(options);
  /** The press that may get a second one. */
  const first = useRef<{ element: Element; at: number; x: number; y: number } | null>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  /** What `wait` holds back. */
  const held = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void } | null>(null);

  useEffect(() => {
    latest.current = options;
  });

  const [props] = useState((): UseDoublePressReturn => {
    const forget = () => {
      clearTimeout(held.current?.timer);
      held.current = null;
      first.current = null;
    };
    /** Runs what is held back now: what follows is something else. */
    const flush = () => {
      const run = held.current?.run;
      forget();
      run?.();
    };
    const double = (event: DoublePressEvent) => {
      forget();
      latest.current.onDouble(event);
    };

    return {
      onPointerDown(event) {
        down.current = { x: event.clientX, y: event.clientY };
      },
      onClick(event) {
        const { disabled, wait, within = 300, distance = 24, onPress } = latest.current;
        const start = down.current;
        down.current = null;
        if (disabled || event.defaultPrevented || !isOurs(event)) return;
        // With these a link opens elsewhere and a list marks more.
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        // A click without a count comes from the keyboard or a screen reader.
        if (event.detail === 0) {
          flush();
          onPress?.(event);
          return;
        }
        const { clientX: x, clientY: y, currentTarget: element, timeStamp: at } = event;
        if (start && Math.hypot(x - start.x, y - start.y) > DRAG) return;
        const before = first.current;
        if (
          before?.element === element &&
          at - before.at <= within &&
          Math.hypot(x - before.x, y - before.y) <= distance
        ) {
          double(event);
          return;
        }
        flush();
        first.current = { element, at, x, y };
        if (!wait) {
          onPress?.(event);
          return;
        }
        const run = () => {
          // React takes it away as soon as the click is over.
          event.currentTarget = element;
          latest.current.onPress?.(event);
        };
        held.current = { run, timer: setTimeout(flush, within) };
      },
      onKeyDown(event) {
        const { disabled, onPress } = latest.current;
        if (disabled || event.defaultPrevented || event.key !== "Enter") return;
        if (event.ctrlKey || event.metaKey || event.altKey || !isOurs(event)) return;
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.shiftKey) {
          // Or the button would be clicked as well, and again while the keys are held.
          event.preventDefault();
          if (!event.repeat) double(event);
        } else if (!event.repeat && !event.currentTarget.matches(CLICKS)) {
          flush();
          onPress?.(event);
        }
      },
      style: STYLE,
    };
  });

  // What is held back goes with the component, and when it is turned off.
  useEffect(() => {
    if (options.disabled) {
      clearTimeout(held.current?.timer);
      held.current = null;
      first.current = null;
    }
  }, [options.disabled]);
  useEffect(() => () => clearTimeout(held.current?.timer), []);

  return props;
}
