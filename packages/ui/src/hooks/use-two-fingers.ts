"use client";

import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useInsertionEffect,
  useState,
} from "react";

export interface TwoFingers {
  /** How far apart they are now, for 1 at the start. */
  scale: number;
  /** How far they have turned since the start, in degrees: clockwise, and also beyond half a turn. */
  turned: number;
  /** The place between them, in px from the top left corner of the element. */
  x: number;
  y: number;
  /** How far that place has gone since the start. */
  dx: number;
  dy: number;
}

export interface UseTwoFingersOptions {
  /** Called when the second finger comes down. */
  onStart?: (() => void) | undefined;
  /** Called at most once for each frame the screen draws. */
  onMove: (fingers: TwoFingers) => void;
  /**
   * Called once for every `onStart`: when one of the two goes, when the browser scrolls instead, or when
   * it is disabled. Not after unmounting.
   */
  onEnd?: (() => void) | undefined;
  /** Leaves one finger to the page, which scrolls with it. Default `false`. */
  pan?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

type FingerHandler = (event: PointerEvent<HTMLElement>) => void;

export interface UseTwoFingersReturn {
  /** For the element round what is moved, not for what moves itself. */
  fingerProps: {
    style: CSSProperties;
    onPointerDown: FingerHandler;
    onPointerMove: FingerHandler;
    onPointerUp: FingerHandler;
    onPointerCancel: FingerHandler;
  };
  /** Whether two fingers are on it. */
  active: boolean;
}

interface Place {
  x: number;
  y: number;
}

/** Fingers closer than this, in px, count as this far apart, or the scale would jump. */
const CLOSEST = 10;

/** How two fingers stand to each other. */
interface Stand extends Place {
  apart: number;
  angle: number;
}

interface Pair {
  ids: number[];
  element: Element;
  /** How they stood at the start. */
  first: Stand;
}

/**
 * Holds a finger to the element, or its moves and its end are lost when what it came down on is taken
 * away. The browser throws for a finger that isn't there.
 */
function isHeld(element: Element, id: number): boolean {
  try {
    element.setPointerCapture?.(id);
    return true;
  } catch {
    return false;
  }
}

/** The fingers on one element. */
function createFingers(show: (active: boolean) => void) {
  let options: UseTwoFingersOptions;
  const places = new Map<number, Place>();
  let pair: Pair | undefined;
  let angle = 0;
  let turned = 0;
  let frame = 0;

  const look = (ids: number[], element: Element): Stand => {
    const [a, b] = ids.map((id) => places.get(id)) as [Place, Place];
    const box = element.getBoundingClientRect();
    return {
      apart: Math.max(CLOSEST, Math.hypot(b.x - a.x, b.y - a.y)),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      x: (a.x + b.x) / 2 - box.left,
      y: (a.y + b.y) / 2 - box.top,
    };
  };

  /** What `onMove` is told now. */
  const measure = ({ ids, element, first }: Pair): TwoFingers => {
    const now = look(ids, element);
    // The shorter way round, so that it goes on beyond half a turn.
    turned += ((now.angle - angle + 540) % 360) - 180;
    angle = now.angle;
    return {
      scale: now.apart / first.apart,
      turned,
      x: now.x,
      y: now.y,
      dx: now.x - first.x,
      dy: now.y - first.y,
    };
  };
  const tell = () => {
    frame = 0;
    if (pair) options.onMove(measure(pair));
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    pair = undefined;
  };
  /** Forgets one finger, or all of them, and ends what they did. */
  const end = (finger?: number) => {
    const had = pair;
    // What waits for its frame is the last place.
    const last = pair && frame ? measure(pair) : undefined;
    stop();
    if (finger === undefined) places.clear();
    else places.delete(finger);
    if (!had) return;
    show(false);
    try {
      if (last) options.onMove(last);
    } finally {
      options.onEnd?.();
    }
  };
  const leave: FingerHandler = ({ pointerId }) => {
    if (pair?.ids.includes(pointerId)) end(pointerId);
    else places.delete(pointerId);
  };

  return {
    use(nextOptions: UseTwoFingersOptions) {
      options = nextOptions;
    },
    end: () => end(),
    forget() {
      if (pair) show(false);
      stop();
      places.clear();
    },
    handlers: {
      onPointerDown(event) {
        if (event.pointerType !== "touch" || options.disabled) return;
        // React's events also come up from a dialog that belongs to the element and stands elsewhere.
        if (!event.currentTarget.contains(event.target as Element)) return;
        // The first finger on the screen: the end of any other was never told.
        if (event.isPrimary) end();
        places.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pair || places.size < 2) return;
        const element = event.currentTarget;
        // One that can't be held, though the new one can, has gone without a word. In a test of jsdom none can.
        if (isHeld(element, event.pointerId)) {
          for (const id of places.keys()) if (!isHeld(element, id)) places.delete(id);
          if (places.size < 2) return;
        }
        const ids = [...places.keys()].slice(-2);
        const first = look(ids, element);
        pair = { ids, element, first };
        angle = first.angle;
        turned = 0;
        show(true);
        options.onStart?.();
      },
      onPointerMove(event) {
        if (!places.has(event.pointerId)) return;
        places.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pair?.ids.includes(event.pointerId)) frame ||= requestAnimationFrame(tell);
      },
      onPointerUp: leave,
      onPointerCancel: leave,
    } satisfies Record<string, FingerHandler>,
  };
}

/**
 * Follows two fingers on an element: how far apart they are, how far they have turned, and the place
 * between them. For a picture, a map or a card that is made larger and turned by hand.
 *
 * Not everybody has two fingers for it: there always have to be buttons that do the same.
 */
export function useTwoFingers(options: UseTwoFingersOptions): UseTwoFingersReturn {
  const { pan = false, disabled = false } = options;
  const [active, setActive] = useState(false);
  const [fingers] = useState(() => createFingers(setActive));
  useInsertionEffect(() => fingers.use(options));
  useEffect(() => {
    if (disabled) fingers.end();
  }, [disabled, fingers]);
  useEffect(() => fingers.forget, [fingers]);

  const touchAction = disabled ? undefined : pan ? "pan-x pan-y" : "none";
  return { fingerProps: { style: { touchAction }, ...fingers.handlers }, active };
}
