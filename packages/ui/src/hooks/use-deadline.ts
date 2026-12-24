"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface UseDeadlineOptions {
  /** Called once for each deadline when it is over: at once when the page wakes up late. */
  onExpire?: (() => void) | undefined;
  /**
   * How often `remaining` changes, in milliseconds, or a function that says so from what is left.
   * Default `1000`, at least `16`.
   */
  tick?: number | ((remaining: number) => number) | undefined;
}

export interface UseDeadlineReturn {
  /**
   * What is left in milliseconds, rounded up to whole ticks and never below 0. `null` without a
   * deadline, on a server and until the page is hydrated.
   */
  remaining: number | null;
  /** `true` once the deadline is over. */
  expired: boolean;
  /** `true` between `pause()` and `resume()`. */
  paused: boolean;
  /** Stops the clock and keeps what is left. */
  pause: () => void;
  /** Goes on with what was left, so the deadline moves on. */
  resume: () => void;
}

type Tick = NonNullable<UseDeadlineOptions["tick"]>;
type Answer = Pick<UseDeadlineReturn, "remaining" | "expired" | "paused">;

const TICK = 1000;
/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;
/** A clock may be put right by a few milliseconds. More than this, and somebody set it back. */
const SET_BACK = 1000;

const nothing: Answer = { remaining: null, expired: false, paused: false };
const onServer = () => nothing;

/** Counts down to `end`, a time stamp. The end is what it keeps, never a number that it lowers. */
function countdown(end: number | null, firstTick: Tick) {
  let tick = firstTick;
  let shift = 0;
  let wall = Date.now();
  let steady = performance.now();
  /** Set while paused: what was left. */
  let held: number | undefined;
  let over = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  /** The time of day, which goes on in a sleeping computer, but never back when the clock is set back. */
  const now = () => {
    const back = performance.now() - steady - (Date.now() - wall);
    if (back > SET_BACK) shift += back;
    wall = Date.now();
    steady = performance.now();
    return wall + shift;
  };

  const span = end === null ? 0 : Math.max(0, end - wall);
  let until = end ?? 0;
  const left = () => held ?? Math.max(0, until - now());
  const stepAt = (rest: number) => {
    const step = typeof tick === "function" ? tick(rest) : tick;
    return Number.isFinite(step) && step > 0 ? Math.max(16, step) : TICK;
  };

  const read = (): Answer => {
    if (end === null) return nothing;
    const rest = left();
    const step = stepAt(rest);
    return {
      remaining: Math.min(span, Math.ceil(rest / step) * step),
      expired: rest <= 0,
      paused: held !== undefined,
    };
  };
  let answer = read();

  const update = () => {
    const next = read();
    if (next.remaining === answer.remaining && next.paused === answer.paused) return;
    answer = next;
    for (const listener of listeners) listener();
  };

  /** Looks at the clock, and sets the timer for the next step. */
  const look = (onExpire?: () => void) => {
    clearTimeout(timer);
    update();
    if (end === null || held !== undefined || over) return;
    const rest = left();
    if (rest <= 0) {
      over = true;
      onExpire?.();
      return;
    }
    const step = stepAt(rest);
    const next = rest - (Math.ceil(rest / step) - 1) * step;
    timer = setTimeout(() => look(onExpire), Math.min(LONGEST, Math.ceil(next)));
  };

  return {
    look,
    answer: () => answer,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setTick: (next: Tick) => {
      tick = next;
    },
    stop: () => clearTimeout(timer),
    pause: () => {
      if (end === null || held !== undefined || left() <= 0) return;
      held = left();
      clearTimeout(timer);
      update();
    },
    resume: () => {
      if (held === undefined) return;
      until = now() + held;
      held = undefined;
    },
  };
}

/** The deadline as a time stamp. An invalid date is none. */
function stampOf(deadline: number | Date | null): number | null {
  const stamp = deadline === null ? Number.NaN : Number(deadline);
  return Number.isFinite(stamp) ? stamp : null;
}

/**
 * Counts down to a moment in time, and is right again as soon as a sleeping computer or a background
 * tab wakes up. Keep the deadline in state or take it from the server: `Date.now() + 5000` written in
 * the render is another deadline each time.
 */
export function useDeadline(
  deadline: number | Date | null,
  options: UseDeadlineOptions = {},
): UseDeadlineReturn {
  const { onExpire, tick = TICK } = options;
  const end = stampOf(deadline);
  const [current, setCurrent] = useState(() => ({ end, clock: countdown(end, tick) }));
  let { clock } = current;
  if (current.end !== end) {
    clock = countdown(end, tick);
    setCurrent({ end, clock });
  }

  const latest = useRef(onExpire);
  const expire = useCallback(() => latest.current?.(), []);
  useEffect(() => {
    latest.current = onExpire;
  }, [onExpire]);

  const { remaining, expired, paused } = useSyncExternalStore(
    clock.subscribe,
    clock.answer,
    onServer,
  );

  useEffect(() => {
    const look = () => clock.look(expire);
    look();
    // Timers stand still or come late in a hidden tab, a page kept for Back and a sleeping computer.
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pageshow", look);
    window.addEventListener("focus", look);
    return () => {
      clock.stop();
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("pageshow", look);
      window.removeEventListener("focus", look);
    };
  }, [clock, expire]);

  // Only a number is looked at again when it changes: a function written in the render always does.
  const pace = typeof tick === "function" ? undefined : tick;
  useEffect(() => clock.setTick(tick), [clock, tick]);
  useEffect(() => {
    if (pace !== undefined) clock.look(expire);
  }, [clock, expire, pace]);

  const pause = useCallback(() => clock.pause(), [clock]);
  const resume = useCallback(() => {
    clock.resume();
    clock.look(expire);
  }, [clock, expire]);

  return { remaining, expired, paused, pause, resume };
}
