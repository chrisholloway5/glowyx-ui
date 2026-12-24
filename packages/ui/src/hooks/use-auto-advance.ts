"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useHydrated } from "./use-hydrated.js";
import { useInView } from "./use-in-view.js";
import { useMotionScope } from "./use-motion-scope.js";
import { usePageVisible } from "./use-page-visible.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseAutoAdvanceOptions {
  /** How many panels there are. */
  count: number;
  /** The place of the panel that shows, counted from 0. You keep it. */
  value: number;
  /** Called with the place of the next panel when the time is up. */
  onValueChange: (value: number) => void;
  /**
   * The region the panels, their tabs and the pause button are in. The pointer or the focus inside it
   * makes the panels wait, and so does having less than half of it in view.
   */
  ref: RefObject<Element | null>;
  /** How long each panel stays, in milliseconds. Default `6000`. */
  interval?: number | undefined;
  /** Whether the panels may change by themselves at all. Default `true`. */
  enabled?: boolean | undefined;
}

export interface UseAutoAdvanceReturn {
  /**
   * Whether the panels change by themselves. Stays `true` while they only wait, for the pointer to
   * leave, say.
   */
  playing: boolean;
  /**
   * Whether there is anything to pause: draw the button only then. `false` on a server, with reduced
   * motion, with fewer than two panels, and without `enabled`.
   */
  canPlay: boolean;
  /** Stops, or starts another round. For the pause button. */
  toggle: () => void;
  /** Stops for good. Call it when somebody chooses a panel. */
  stop: () => void;
  /**
   * For the element that shows the time: give it both, and a CSS animation of your own. The key
   * changes whenever the time starts anew. Don't spread it: React wants a key by itself.
   */
  progress: {
    key: number;
    style: { animationDuration: string; animationPlayState: "running" | "paused" };
  };
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const PRESSABLE = "button, a, label, input, [role=button], [role=switch]";

const activeElement = (inside: Element) =>
  (inside.getRootNode() as Document | ShadowRoot).activeElement ?? null;

/**
 * Moves through a few panels by itself: one round, back to the panel it began with. It waits while
 * the pointer or the focus is in the region, while less than half of the region is in view, in a hidden
 * tab, and while a Motion Scope is paused. Afterwards the panel gets its full time again.
 *
 * It holds no panels and draws nothing. Give the region a pause button, and call `stop` when somebody
 * chooses a panel.
 */
export function useAutoAdvance({
  count,
  value,
  onValueChange,
  ref,
  interval = 6000,
  enabled = true,
}: UseAutoAdvanceOptions): UseAutoAdvanceReturn {
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const inView = useInView(ref, { amount: 0.5 });
  const still = useMotionScope()?.paused ?? false;

  const [stopped, setStopped] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);

  // NaN too, which is never the same as itself, comes to 0: nothing to run.
  const time = interval > 0 ? Math.min(interval, LONGEST) : 0;
  const canPlay = hydrated && enabled && !reduced && count > 1 && time > 0;
  const playing = canPlay && !stopped;
  const running = playing && inView && visible && !still && !pointerInside && !focusInside;

  /** `turn` counts how often the time has started. `asked` is the panel the parent was asked for. */
  const [turns, setTurns] = useState({
    turn: 0,
    asked: null as number | null,
    /** How many panels of this round have come. */
    done: 0,
    value,
    running,
    time,
  });
  if (turns.value !== value || turns.running !== running || turns.time !== time) {
    // Only what was asked for counts: a parent that refuses is asked again, and the round goes on.
    const arrived = turns.value !== value && turns.asked === value;
    const done = turns.done + (arrived ? 1 : 0);
    setTurns({
      turn: turns.turn + (running || turns.value !== value ? 1 : 0),
      asked: arrived ? null : turns.asked,
      done,
      value,
      running,
      time,
    });
    if (arrived && done >= count) setStopped(true);
  }

  const advance = useStableCallback(() => {
    const next = (value + 1) % count;
    setTurns((now) => ({ ...now, turn: now.turn + 1, asked: next }));
    onValueChange(next);
  });

  const { turn } = turns;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new turn is a new timer
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(advance, time);
    return () => clearTimeout(timer);
  }, [running, time, turn, advance]);

  // An empty list is one that is still loading: the place stays until the panels are there.
  const last = count > 0 && value >= count ? count - 1 : null;
  const moveBack = useStableCallback(onValueChange);
  useEffect(() => {
    if (last !== null) moveBack(last);
  }, [last, moveBack]);

  /** What was pressed last, to know the button that started it. */
  const pressed = useRef<Element | null>(null);
  /**
   * That button doesn't make the panels wait, or pressing "Start" would do nothing for as long as the
   * pointer or the focus stays on it.
   */
  const starter = useRef<Element | null>(null);

  const attach = useCallback((region: Element) => {
    const page = region.ownerDocument;
    const holds = (target: EventTarget | null) => !starter.current?.contains(target as Node | null);
    const onClick = (event: Event) => {
      // The path, since a shadow root hides what is inside it from the page.
      const target = event.composedPath()[0];
      pressed.current = target instanceof Element ? (target.closest(PRESSABLE) ?? target) : null;
    };
    const onPointerOver = (event: Event) => setPointerInside(holds(event.target));
    const onPointerLeave = () => setPointerInside(false);
    const onFocusIn = (event: Event) => setFocusInside(holds(event.target));
    const onFocusOut = (event: Event) => {
      const to = (event as FocusEvent).relatedTarget as Node | null;
      // Somebody who goes to another window leaves the focus where it was.
      const active = activeElement(region);
      if (!region.contains(to) && !(active === event.target && !page.hasFocus())) {
        setFocusInside(false);
      }
    };

    page.addEventListener("click", onClick, true);
    region.addEventListener("pointerover", onPointerOver);
    region.addEventListener("pointerleave", onPointerLeave);
    region.addEventListener("focusin", onFocusIn);
    region.addEventListener("focusout", onFocusOut);
    // The pointer and the focus may have come before this script did. After a tap, :hover stays where
    // the finger was, so only a device that can hover is asked.
    if (region.matches(":hover") && window.matchMedia("(hover: hover)").matches) {
      setPointerInside(true);
    }
    const active = activeElement(region);
    if (active && region.contains(active)) setFocusInside(holds(active));
    return () => {
      page.removeEventListener("click", onClick, true);
      region.removeEventListener("pointerover", onPointerOver);
      region.removeEventListener("pointerleave", onPointerLeave);
      region.removeEventListener("focusin", onFocusIn);
      region.removeEventListener("focusout", onFocusOut);
      setPointerInside(false);
      setFocusInside(false);
    };
  }, []);
  useAttach(ref, attach);

  // No dependencies: what has the focus may leave the page, and some browsers don't say so.
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    if (focusInside && ref.current && !ref.current.contains(activeElement(ref.current))) {
      setFocusInside(false);
    }
  });

  const stop = useCallback(() => {
    starter.current = null;
    setStopped(true);
  }, []);

  const toggle = useStableCallback(() => {
    if (!canPlay) return;
    if (playing) {
      stop();
      return;
    }
    starter.current = pressed.current;
    setPointerInside(false);
    setFocusInside(false);
    setTurns((now) => ({ ...now, done: 0, asked: null }));
    setStopped(false);
  });

  return {
    playing,
    canPlay,
    toggle,
    stop,
    progress: {
      key: turn,
      style: {
        animationDuration: `${time}ms`,
        animationPlayState: running ? "running" : "paused",
      },
    },
  };
}
