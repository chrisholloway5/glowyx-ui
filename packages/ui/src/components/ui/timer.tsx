"use client";

import { cn } from "cn";
import { PauseIcon, PlayIcon, RotateCcwIcon, TimerIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  type TableHTMLAttributes,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDuration } from "../../lib/duration-format.js";
import { formatClock } from "../../lib/media-time.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import { Button, type ButtonProps } from "./button.js";

/** What to keep of a timer, so that it goes on after a reload. */
export interface TimerState {
  /** The moment since which it runs, as an ISO text. `null` while it stands still. */
  startedAt: string | null;
  /** The seconds that had passed before that moment, or all of them while it stands still. */
  elapsed: number;
  running: boolean;
  /** The seconds that had passed at the end of each lap. */
  laps: readonly number[];
}

export interface TimerRunningDetails {
  /** What changed it: one of the buttons, or the end of the time. */
  reason: "start" | "pause" | "reset" | "end";
}

export interface UseTimerOptions {
  /** Counts what has passed, or what is left of `duration`. Default `"up"`. */
  mode?: "up" | "down" | undefined;
  /** How many seconds it runs. Running down it is needed; running up it goes on without an end when it is left out. */
  duration?: number | undefined;
  /** Whether it runs. Use with `onRunningChange` to control it. */
  running?: boolean | undefined;
  /** Whether it starts by itself. Default `false`. */
  defaultRunning?: boolean | undefined;
  /** Runs when it starts and stops. */
  onRunningChange?: ((running: boolean, details: TimerRunningDetails) => void) | undefined;
  /** Runs once when the time is over. `overBy` says how many seconds ago that was: a sleeping computer is late. */
  onEnd?: ((details: { overBy: number }) => void) | undefined;
  /** Goes on after the end and shows by how much. Default `false`. */
  overrun?: boolean | undefined;
  /** The moment since which it runs, as `onStateChange` gave it, or from your server. It follows when this changes. */
  startedAt?: InstantLike | null | undefined;
  /** The seconds that had passed before `startedAt`, or altogether. It follows when this changes. Default `0`. */
  elapsed?: number | undefined;
  /** The laps at the start, each as the seconds that had passed at its end. */
  defaultLaps?: readonly number[] | undefined;
  /** Runs when it starts, stops, is reset or ends, and with each lap: keep this, and it can go on after a reload. */
  onStateChange?: ((state: TimerState) => void) | undefined;
  /** The time on the server, for the HTML of a timer with `startedAt`. Without it the time shows in the browser. */
  now?: InstantLike | undefined;
}

export interface TimerLapTime {
  /** 1 for the first. */
  number: number;
  /** The seconds it took. */
  time: number;
  /** The seconds that had passed at its end. */
  total: number;
  /** The quickest or the slowest, from three laps on. */
  rank: "fastest" | "slowest" | undefined;
}

export interface UseTimerReturn {
  mode: "up" | "down";
  /** In seconds. `null` when it has no end. */
  duration: number | null;
  status: "idle" | "running" | "paused" | "finished";
  running: boolean;
  /** The time is over. With `overrun` it may still be running. */
  finished: boolean;
  /** Whole seconds that have passed. `null` on a server that isn't told the time. */
  elapsed: number | null;
  /** Whole seconds that are left, 0 only at the end. `null` when it has no end. */
  remaining: number | null;
  /** Whole seconds since the end, with `overrun`. */
  overBy: number;
  laps: readonly TimerLapTime[];
  /** The seconds that have passed right now, with fractions. For events and animation frames. */
  getElapsed: () => number;
  /** Starts it, or goes on. At the end it begins anew. */
  start: () => void;
  pause: () => void;
  /** Stops it, and takes the time and the laps back to the start. */
  reset: () => void;
  /** Ends a lap. Does nothing while it stands still. */
  lap: () => void;
  /** What happened last, for a live region, and the seconds that had passed. Nothing at first. */
  event: { type: "started" | "paused" | "finished" | "minute-left"; elapsed: number } | null;
}

/** What the clock below says in milliseconds. */
interface Reading {
  elapsed: number | null;
  running: boolean;
  laps: readonly number[];
  event: UseTimerReturn["event"];
}

interface Course {
  isDown: boolean;
  /** Where it ends, or `null`. */
  limit: number | null;
  overrun: boolean;
}

const MINUTE = 60_000;
/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;
/** A clock may be put right by a few milliseconds. More than this, and somebody set it back. */
const SET_BACK = 1000;

/** Which step is shown: whole seconds or tenths. What is left rounds up, so that 0 is the end. */
function stepsOf(
  elapsed: number,
  { isDown, limit }: Pick<Course, "isDown" | "limit">,
  step: number,
) {
  if (!isDown || limit === null) return Math.floor(elapsed / step);
  return elapsed > limit
    ? Math.floor((elapsed - limit) / step)
    : Math.ceil((limit - elapsed) / step);
}

/**
 * A stopwatch. It keeps the moment it was started and never adds up ticks, so whatever makes a timer
 * late makes no difference to the time.
 */
function createClock(first: {
  base: number;
  since: number | null;
  runs: boolean;
  laps: readonly number[];
}) {
  let { base, since, laps } = first;
  /** It is to run, and starts as soon as it is on the page. */
  let isDue = first.runs && since === null;
  let course: Course = { isDown: false, limit: null, overrun: false };
  // eslint-disable-next-line -- it is only kept out of the rest
  let onEnd = (_overBy: number, _isFirst: boolean) => {};
  let hasEnded = false;
  let isMinuteAhead = false;
  let event: Reading["event"] = null;
  let reading: Reading | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  let shift = 0;
  let wall = 0;
  let steady = 0;
  /** The time of day, which goes on in a sleeping computer, but never back when the clock is set back. */
  const now = () => {
    const back = wall === 0 ? 0 : performance.now() - steady - (Date.now() - wall);
    if (back > SET_BACK) shift += back;
    wall = Date.now();
    steady = performance.now();
    return wall + shift;
  };
  const elapsed = () => (since === null ? base : base + Math.max(0, now() - since));

  const read = (): Reading => ({
    elapsed: elapsed(),
    running: since !== null || isDue,
    laps,
    event,
  });
  const publish = (type?: NonNullable<Reading["event"]>["type"]) => {
    if (type) event = { type, elapsed: elapsed() / 1000 };
    reading = read();
    for (const listener of listeners) listener();
  };

  const look = () => {
    clearTimeout(timer);
    if (since === null) return;
    const { limit, isDown, overrun } = course;
    const at = elapsed();
    const left = limit === null ? Number.POSITIVE_INFINITY : limit - at;
    if (left > 0) hasEnded = false;
    // Again when it went on after its end, and may no longer.
    if (left <= 0 && !(hasEnded && overrun)) {
      const isFirst = !hasEnded;
      hasEnded = true;
      if (!overrun) {
        base = limit ?? 0;
        since = null;
      }
      publish(isFirst ? "finished" : undefined);
      onEnd(Math.max(0, -left) / 1000, isFirst);
      look();
      return;
    }
    const isMinuteOver = isMinuteAhead && left <= MINUTE;
    isMinuteAhead = left > MINUTE;
    const isHidden = document.visibilityState === "hidden";
    // Not when a computer wakes up with ten seconds left.
    if (isMinuteOver && left > MINUTE - 5000) publish("minute-left");
    else if (
      !isHidden &&
      stepsOf(at, course, 1000) !== stepsOf(reading?.elapsed ?? -1, course, 1000)
    ) {
      publish();
    }
    const toEnd = left > 0 ? left : Number.POSITIVE_INFINITY;
    const beyond = isDown && limit !== null ? at - limit : at;
    const toStep = 1000 - (((beyond % 1000) + 1000) % 1000);
    // Nobody sees the seconds of a hidden tab. Its end counts.
    const wait = isHidden ? toEnd : Math.min(toEnd, toStep);
    if (wait !== Number.POSITIVE_INFINITY)
      timer = setTimeout(look, Math.min(LONGEST, Math.ceil(wait)));
  };

  return {
    elapsed,
    look,
    /** Looks at the clock when it is first asked, which no server does. */
    read: () => {
      reading ??= read();
      return reading;
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    begin: () => {
      if (!isDue) return false;
      isDue = false;
      since = now();
      publish();
      return true;
    },
    stop: () => clearTimeout(timer),
    steer: (next: Course, end: typeof onEnd) => {
      course = next;
      onEnd = end;
    },
    /** Says whether that changed anything. */
    run: (runs: boolean) => {
      isDue = false;
      if (runs === (since !== null)) return false;
      const { limit, overrun } = course;
      if (runs) {
        if (limit !== null && base >= limit && !overrun) {
          base = 0;
          laps = [];
        }
        since = now();
      } else {
        base = elapsed();
        since = null;
      }
      publish(runs ? "started" : "paused");
      look();
      return true;
    },
    reset: () => {
      base = 0;
      since = null;
      isDue = false;
      laps = [];
      event = null;
      hasEnded = false;
      isMinuteAhead = false;
      publish();
      look();
    },
    lap: () => {
      if (since === null) return false;
      laps = [...laps, elapsed()];
      publish();
      return true;
    },
    /** Follows what was kept elsewhere, unless it is what this clock said itself. */
    follow: (nextBase: number, nextSince: number | null) => {
      const start = nextSince === null ? null : nextSince + shift;
      const isSame = Math.abs(base - nextBase) < 2 && Math.abs((since ?? 0) - (start ?? 0)) < 2;
      if (isSame) return;
      base = nextBase;
      since = start;
      // Another time, with an end of its own.
      if (!course.overrun) hasEnded = false;
      isDue = false;
      publish();
      look();
    },
    state: (): TimerState => ({
      // By the clock as it is set now, or after a reload the start could lie in the future.
      startedAt: since === null ? null : new Date(since - shift).toISOString(),
      elapsed: Math.round(base) / 1000,
      running: since !== null,
      laps: laps.map((lap) => Math.round(lap) / 1000),
    }),
  };
}

const millis = (seconds: number | undefined) =>
  seconds !== undefined && seconds > 0 && Number.isFinite(seconds) ? seconds * 1000 : 0;

function lapsOf(totals: readonly number[]): TimerLapTime[] {
  const times = totals.map((total, index) => total - (totals[index - 1] ?? 0));
  const best = Math.min(...times);
  const worst = Math.max(...times);
  const isRanked = times.length > 2 && best !== worst;
  return times.map((time, index) => ({
    number: index + 1,
    time: time / 1000,
    total: (totals[index] ?? 0) / 1000,
    rank:
      isRanked && time === best ? "fastest" : isRanked && time === worst ? "slowest" : undefined,
  }));
}

/**
 * The time and the functions of a timer, to draw one of your own. It renders once a second while it
 * runs. Read `getElapsed` in animation frames for anything finer.
 */
export function useTimer(options: UseTimerOptions = {}): UseTimerReturn {
  const { mode = "up", duration, overrun = false, now } = options;
  const {
    running: wanted,
    defaultRunning = false,
    onRunningChange,
    onEnd,
    onStateChange,
  } = options;
  const base = millis(options.elapsed);
  const epoch = options.startedAt == null ? Number.NaN : epochOf(options.startedAt);
  const since = Number.isNaN(epoch) ? null : epoch;
  const isDown = mode === "down";
  const limit = duration === undefined && !isDown ? null : millis(duration);

  const [{ clock, onServer }] = useState(() => {
    const laps = (options.defaultLaps ?? []).map((lap) => lap * 1000);
    const start = wanted === false ? null : since;
    const runs = start !== null || (wanted ?? defaultRunning);
    const passed =
      start === null ? 0 : now === undefined ? null : Math.max(0, epochOf(now) - start);
    const onServer: Reading = {
      elapsed: passed === null ? null : base + passed,
      running: runs,
      laps,
      event: null,
    };
    return { clock: createClock({ base, since: start, runs, laps }), onServer };
  });
  const reading = useSyncExternalStore(clock.subscribe, clock.read, () => onServer);

  const report = () => onStateChange?.(clock.state());
  const end = useStableCallback((overBy: number, isFirst: boolean) => {
    if (isFirst) onEnd?.({ overBy });
    if (overrun) return;
    onRunningChange?.(false, { reason: "end" });
    report();
  });

  useIsomorphicLayoutEffect(() => {
    clock.steer({ isDown, limit, overrun }, end);
    clock.look();
  }, [clock, isDown, limit, overrun, end]);

  const seen = useRef({ base, since });
  useIsomorphicLayoutEffect(() => {
    if (seen.current.base === base && seen.current.since === since) return;
    seen.current = { base, since };
    clock.follow(base, wanted === false ? null : since);
  }, [clock, base, since, wanted]);

  const steered = useRef(wanted);
  const follow = useStableCallback((running: boolean) => {
    if (clock.run(running)) report();
  });
  useEffect(() => {
    if (steered.current === wanted) return;
    steered.current = wanted;
    if (wanted !== undefined) follow(wanted);
  }, [wanted, follow]);

  const begin = useStableCallback(() => {
    if (clock.begin()) report();
  });
  useEffect(() => {
    const { look } = clock;
    begin();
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
  }, [clock, begin]);

  const { event } = reading;
  const isOver = reading.elapsed !== null && limit !== null && reading.elapsed >= limit;
  const running = reading.running && !(isOver && !overrun);
  const elapsed = isOver && !overrun ? limit : reading.elapsed;
  const left =
    elapsed === null || limit === null ? null : Math.max(0, Math.ceil((limit - elapsed) / 1000));

  const change = (next: boolean) => {
    if (next === running) return;
    if (wanted === undefined || wanted === next) follow(next);
    onRunningChange?.(next, { reason: next ? "start" : "pause" });
  };
  const start = useStableCallback(() => change(true));
  const pause = useStableCallback(() => change(false));
  const reset = useStableCallback(() => {
    clock.reset();
    if (running) onRunningChange?.(false, { reason: "reset" });
    report();
  });
  const lap = useStableCallback(() => {
    if (clock.lap()) report();
  });
  const laps = useMemo(() => lapsOf(reading.laps), [reading.laps]);

  return {
    mode,
    duration: limit === null ? null : limit / 1000,
    status: isOver ? "finished" : running ? "running" : elapsed === 0 ? "idle" : "paused",
    running,
    finished: isOver,
    elapsed:
      elapsed === null
        ? null
        : isDown && limit !== null && left !== null && !isOver
          ? Math.max(0, Math.floor(limit / 1000 - left))
          : Math.floor(elapsed / 1000),
    remaining: left,
    overBy: isOver && limit !== null ? Math.floor(((elapsed ?? 0) - limit) / 1000) : 0,
    laps,
    getElapsed: () => clock.elapsed() / 1000,
    start,
    pause,
    reset,
    lap,
    event,
  };
}

export interface TimerLabels {
  /** The button before it runs. "Start". */
  start: string;
  /** The button while it runs. "Pause". */
  pause: string;
  /** The button while it is paused. "Continue". */
  resume: string;
  /** "Reset". */
  reset: string;
  /** The button that ends a lap, and the head of their numbers. "Lap". */
  lap: string;
  /** Names the table of laps. "Laps". */
  laps: string;
  /** The head of the time of each lap. "Time". */
  time: string;
  /** The head of the time that had passed. "Total". */
  total: string;
  /** "Fastest". */
  fastest: string;
  /** "Slowest". */
  slowest: string;
  /** Said when it starts, with the time in words. */
  started: (time: string) => string;
  /** Said when it pauses, with the time in words. */
  paused: (time: string) => string;
  /** Said at the end. "Time is up". */
  finished: string;
  /** Said a minute before the end. "1 minute left". */
  minuteLeft: string;
  /** Read in place of the time after the end, with the time since then in words. */
  over: (time: string) => string;
}

const defaultLabels: TimerLabels = {
  start: "Start",
  pause: "Pause",
  resume: "Continue",
  reset: "Reset",
  lap: "Lap",
  laps: "Laps",
  time: "Time",
  total: "Total",
  fastest: "Fastest",
  slowest: "Slowest",
  started: (time) => `Started, ${time}`,
  paused: (time) => `Paused, ${time}`,
  finished: "Time is up",
  minuteLeft: "1 minute left",
  over: (time) => `${time} over`,
};

interface TimerContextValue {
  timer: UseTimerReturn;
  variant: "text" | "ring" | "compact";
  size: "sm" | "md" | "lg";
  hasTenths: boolean;
  locale: Intl.LocalesArgument;
  labels: TimerLabels;
}

const TimerContext = createContext<TimerContextValue | null>(null);

function useTimerContext(part: string): TimerContextValue {
  const context = useContext(TimerContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must be inside a Timer.`);
  return context;
}

export interface TimerOwnProps extends UseTimerOptions {
  /** A large time, one with a ring around it, or a small one with icon buttons in one row. Default `"text"`. */
  variant?: "text" | "ring" | "compact" | undefined;
  /** The size of the time and of the buttons. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How finely it is shown. With reduced motion tenths show only while it stands still. Default `"second"`. */
  interval?: "second" | "tenth" | undefined;
  /** The language of what screen readers say. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words for the buttons, the laps and what is announced. */
  labels?: Partial<TimerLabels> | undefined;
  /** The parts. Default: the time, and the buttons to start and to reset. */
  children?: ReactNode | undefined;
}

export type TimerProps = TimerOwnProps & Omit<HTMLAttributes<HTMLDivElement>, keyof TimerOwnProps>;

/** A stopwatch, or a set time that runs down. What it is for goes into an `aria-label`. */
export const Timer = forwardRef<HTMLDivElement, TimerProps>(function Timer(
  {
    mode,
    duration,
    running,
    defaultRunning,
    onRunningChange,
    onEnd,
    overrun,
    startedAt,
    elapsed,
    defaultLaps,
    onStateChange,
    now,
    variant = "text",
    size = "md",
    interval = "second",
    locale: ownLocale,
    labels: ownLabels,
    className,
    children,
    ...props
  },
  ref,
) {
  const timer = useTimer({
    mode,
    duration,
    running,
    defaultRunning,
    onRunningChange,
    onEnd,
    overrun,
    startedAt,
    elapsed,
    defaultLaps,
    onStateChange,
    now,
  });
  const locale = useFormatLocale(ownLocale);
  const labels = { ...defaultLabels, ...ownLabels };
  const hasTenths = interval === "tenth";
  return (
    <TimerContext.Provider value={{ timer, variant, size, hasTenths, locale, labels }}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for the controls of a form */}
      <div
        ref={ref}
        role="group"
        data-slot="timer"
        data-variant={variant}
        data-size={size}
        data-status={timer.status}
        className={cn(
          "relative flex w-fit max-w-full items-center text-foreground",
          variant === "compact"
            ? "gap-0.5 rounded-full border border-border bg-background py-0.5 ps-3 pe-0.5"
            : size === "lg"
              ? "flex-col gap-6"
              : "flex-col gap-4",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <TimerDisplay />
            <div
              data-slot="timer-controls"
              className={
                variant === "compact" ? "flex shrink-0" : "flex flex-wrap justify-center gap-2"
              }
            >
              <TimerStart />
              <TimerReset />
            </div>
          </>
        )}
        <span aria-live="polite" data-slot="timer-announcement" className="sr-only">
          {timer.event && announcementOf(timer.event, timer, labels, locale)}
        </span>
      </div>
    </TimerContext.Provider>
  );
});

function announcementOf(
  event: NonNullable<UseTimerReturn["event"]>,
  { mode, duration }: UseTimerReturn,
  labels: TimerLabels,
  locale: Intl.LocalesArgument,
): string {
  if (event.type === "finished") return labels.finished;
  if (event.type === "minute-left") return labels.minuteLeft;
  const text = wordsOf(event.elapsed * 1000, mode, duration, labels, locale);
  return event.type === "started" ? labels.started(text) : labels.paused(text);
}

/** The course again, from what the hook returns. */
const courseOf = (mode: "up" | "down", duration: number | null) => ({
  isDown: mode === "down",
  limit: duration === null ? null : duration * 1000,
});

function wordsOf(
  elapsed: number,
  mode: "up" | "down",
  duration: number | null,
  labels: TimerLabels,
  locale: Intl.LocalesArgument,
): string {
  const course = courseOf(mode, duration);
  const words = formatDuration(stepsOf(elapsed, course, 1000), {
    units: ["hour", "minute", "second"],
    locale,
  });
  const isOver = course.isDown && course.limit !== null && elapsed >= course.limit + 1000;
  return isOver ? labels.over(words) : words;
}

/** What the display shows: "+0:12", and ".3" beside it. */
function faceOf(elapsed: number, mode: "up" | "down", duration: number | null, hasTenths: boolean) {
  const course = courseOf(mode, duration);
  const steps = stepsOf(elapsed, course, hasTenths ? 100 : 1000);
  const seconds = hasTenths ? Math.floor(steps / 10) : steps;
  const isOver = course.isDown && course.limit !== null && elapsed > course.limit && steps > 0;
  return {
    clock: `${isOver ? "+" : ""}${formatClock(seconds, { hours: (duration ?? 0) >= 3600 })}`,
    tenth: `.${hasTenths ? steps % 10 : 0}`,
  };
}

const timeSizes = {
  text: {
    sm: "[--glowyx-timer-size:var(--glowyx-timer-time-text,2rem)]",
    md: "[--glowyx-timer-size:var(--glowyx-timer-time-text,3rem)]",
    lg: "[--glowyx-timer-size:var(--glowyx-timer-time-text,4.5rem)]",
  },
  ring: {
    sm: "[--glowyx-timer-size:var(--glowyx-timer-time-text,1.75rem)]",
    md: "[--glowyx-timer-size:var(--glowyx-timer-time-text,2.5rem)]",
    lg: "[--glowyx-timer-size:var(--glowyx-timer-time-text,3.5rem)]",
  },
  compact: { sm: "text-[0.8125rem]", md: "text-sm", lg: "text-base" },
};

const ringSizes = {
  sm: "w-(--glowyx-timer-ring-width,--spacing(32))",
  md: "w-(--glowyx-timer-ring-width,--spacing(44))",
  lg: "w-(--glowyx-timer-ring-width,--spacing(60))",
};

export type TimerDisplayProps = HTMLAttributes<HTMLDivElement>;

/** The time. Screen readers get it in words when they come to it, and aren't told each second. */
export const TimerDisplay = forwardRef<HTMLDivElement, TimerDisplayProps>(function TimerDisplay(
  { className, children, ...props },
  ref,
) {
  const { timer, variant, size, hasTenths, labels, locale } = useTimerContext("TimerDisplay");
  const { mode, duration, running, finished, elapsed, getElapsed } = timer;
  const isStill = useReducedMotion();
  const isTicking = running && hasTenths && !isStill;
  const clockRef = useRef<HTMLSpanElement>(null);
  const tenthRef = useRef<HTMLSpanElement>(null);
  const isKnown = elapsed !== null;

  const draw = () => {
    if (!isKnown || !hasTenths) return;
    const face = faceOf(Math.round(getElapsed() * 1000), mode, duration, true);
    if (clockRef.current) clockRef.current.textContent = face.clock;
    if (tenthRef.current) tenthRef.current.textContent = face.tenth;
  };
  const drawLatest = useStableCallback(draw);
  // React knows nothing of the tenths, so it would leave an old one standing.
  useIsomorphicLayoutEffect(draw);
  useEffect(() => {
    if (!isTicking) return;
    let frame = requestAnimationFrame(function next() {
      drawLatest();
      frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [isTicking, drawLatest]);

  // From what is left, as a duration may have half a second.
  const passed =
    mode === "down" && duration !== null
      ? finished
        ? duration + timer.overBy
        : duration - (timer.remaining ?? 0)
      : (elapsed ?? 0);
  const face = isKnown ? faceOf(passed * 1000, mode, duration, false) : undefined;
  const clock = face?.clock ?? "-:--";
  // Room for the longest there is going to be, or everything beside it would move at ten minutes.
  const places =
    Math.max(clock.length, formatClock(duration ?? 0).length, 5) + (hasTenths ? 1.2 : 0);
  const isLate = finished && timer.overBy > 0;

  return (
    <div
      ref={ref}
      role="timer"
      data-slot="timer-display"
      style={{ "--glowyx-timer-places": places } as object}
      className={cn(
        "relative max-w-full",
        variant === "ring" && "@container grid aspect-square place-items-center",
        variant === "ring" && ringSizes[size],
        timeSizes[variant][size],
        className,
      )}
      {...props}
    >
      {variant === "ring" ? <Ring timer={timer} /> : null}
      <span
        aria-hidden="true"
        dir="ltr"
        data-slot="timer-time"
        className={cn(
          "block min-w-[calc(var(--glowyx-timer-places)*1ch)] whitespace-nowrap text-center font-medium tabular-nums leading-none",
          variant === "text" &&
            "text-[length:min(var(--glowyx-timer-size),calc(140vw/var(--glowyx-timer-places)))] tracking-tight",
          variant === "ring" &&
            "text-[length:min(var(--glowyx-timer-size),calc(120cqi/var(--glowyx-timer-places)))] tracking-tight",
          isLate ? "text-destructive" : finished && "text-primary",
        )}
      >
        <span ref={clockRef} data-slot="timer-clock">
          {clock}
        </span>
        {hasTenths ? (
          <span
            ref={tenthRef}
            data-slot="timer-tenth"
            className={cn(
              "text-[0.6em] text-muted-foreground",
              (!isKnown || (running && isStill)) && "invisible",
            )}
          >
            .0
          </span>
        ) : null}
      </span>
      <span data-slot="timer-words" className="sr-only" suppressHydrationWarning>
        {isKnown ? wordsOf(passed * 1000, mode, duration, labels, locale) : ""}
      </span>
      {children}
    </div>
  );
});

/** The rest of the time as a ring, or what has passed when it runs up: a round for each minute without an end. */
function Ring({ timer }: { timer: UseTimerReturn }) {
  const { mode, duration, running, finished, elapsed, getElapsed } = timer;
  const isEndless = duration === null || duration === 0;
  const round = isEndless ? 60 : duration;
  // While it runs, the ring is on its way to where it has to be a second later.
  const passed = elapsed === null ? 0 : finished ? round : running ? elapsed + 1 : getElapsed();
  const share = isEndless
    ? elapsed === null
      ? 0
      : ((running ? elapsed : passed) % 60) / 60 + (running ? 1 / 60 : 0)
    : Math.min(1, passed / round);
  const part = Math.max(0, mode === "down" ? 1 - share : share);
  const isNewRound = isEndless && elapsed !== null && elapsed % 60 === 0;
  return (
    <>
      <span
        aria-hidden="true"
        data-slot="timer-glow"
        className={cn(
          "absolute inset-1 rounded-full opacity-0 transition-opacity duration-300 motion-reduce:transition-none",
          "shadow-[0_0_2rem_-0.25rem_color-mix(in_oklab,var(--glowyx-timer-fill,--theme(--color-primary))_calc(20%+var(--glow-dark,0)*30%),transparent)]",
          running && !finished && "opacity-100",
        )}
      />
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        data-slot="timer-ring"
        className="-rotate-90 absolute inset-0 size-full fill-none stroke-[4] rtl:-scale-y-100"
      >
        <circle
          cx="50"
          cy="50"
          r="47"
          data-slot="timer-ring-track"
          className="stroke-muted forced-colors:stroke-[GrayText]"
        />
        <circle
          cx="50"
          cy="50"
          r="47"
          pathLength="100"
          strokeDasharray="100"
          strokeLinecap="round"
          strokeDashoffset={100 - part * 100}
          data-slot="timer-ring-rest"
          className={cn(
            "stroke-(color:--glowyx-timer-fill,--theme(--color-primary)) forced-colors:stroke-[Highlight]",
            part === 0 && "opacity-0",
            running &&
              !isNewRound &&
              "motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-linear",
          )}
        />
      </svg>
    </>
  );
}

const buttonSizes = {
  sm: { text: "sm", icon: "icon-xs" },
  md: { text: "md", icon: "icon-sm" },
  lg: { text: "lg", icon: "icon" },
} as const;

/** What a button of the timer has in its variant: an icon alone in the compact one. */
function useTimerButton(part: string) {
  const context = useTimerContext(part);
  const isCompact = context.variant === "compact";
  const sizes = buttonSizes[context.size];
  return { ...context, isCompact, buttonSize: isCompact ? sizes.icon : sizes.text };
}

export type TimerStartProps = ButtonProps;

/** Starts, pauses and goes on. Its name says what a press does. */
export const TimerStart = forwardRef<HTMLElement, TimerStartProps>(function TimerStart(
  { onClick, children, ...props },
  ref,
) {
  const { timer, labels, isCompact, buttonSize } = useTimerButton("TimerStart");
  const { running, status } = timer;
  // Beyond its end it goes on as well.
  const isBegun = status === "paused" || timer.overBy > 0;
  const now = running ? "pause" : isBegun ? "resume" : "start";
  const Icon = running ? PauseIcon : PlayIcon;
  return (
    <Button
      ref={ref}
      data-slot="timer-start"
      size={buttonSize}
      variant={isCompact ? "ghost" : "default"}
      aria-label={isCompact ? labels[now] : undefined}
      disabled={timer.duration === 0}
      className={isCompact ? "rounded-full" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (running) timer.pause();
        else timer.start();
      }}
      {...props}
    >
      {children ??
        (isCompact ? (
          <Icon aria-hidden="true" data-slot="timer-icon" className="fill-current" />
        ) : (
          // All three in one place, so that the button is as wide as the longest.
          <span data-slot="timer-start-label" className="grid">
            {(["start", "pause", "resume"] as const).map((name) => (
              <span
                key={name}
                aria-hidden={name === now ? undefined : true}
                data-slot="timer-start-word"
                className={cn(
                  "flex items-center justify-center gap-2 [grid-area:1/1]",
                  name !== now && "invisible",
                )}
              >
                <Icon aria-hidden="true" data-slot="timer-icon" className="fill-current" />
                {labels[name]}
              </span>
            ))}
          </span>
        ))}
    </Button>
  );
});

export type TimerResetProps = ButtonProps;

/** Stops it, and takes the time and the laps back to the start. */
export const TimerReset = forwardRef<HTMLElement, TimerResetProps>(function TimerReset(
  { onClick, children, ...props },
  ref,
) {
  const { timer, labels, isCompact, buttonSize } = useTimerButton("TimerReset");
  return (
    <Button
      ref={ref}
      data-slot="timer-reset"
      size={buttonSize}
      variant="ghost"
      aria-label={isCompact ? labels.reset : undefined}
      disabled={timer.status === "idle"}
      // The press switches it off, and it keeps the focus.
      focusableWhenDisabled
      className={isCompact ? "rounded-full" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) timer.reset();
      }}
      {...props}
    >
      {children ??
        (isCompact ? <RotateCcwIcon aria-hidden="true" data-slot="timer-icon" /> : labels.reset)}
    </Button>
  );
});

export type TimerLapProps = ButtonProps;

/** Ends a lap, which TimerLaps lists. */
export const TimerLap = forwardRef<HTMLElement, TimerLapProps>(function TimerLap(
  { onClick, children, ...props },
  ref,
) {
  const { timer, labels, isCompact, buttonSize } = useTimerButton("TimerLap");
  return (
    <Button
      ref={ref}
      data-slot="timer-lap"
      size={buttonSize}
      variant="ghost"
      aria-label={isCompact ? labels.lap : undefined}
      disabled={!timer.running}
      focusableWhenDisabled
      className={isCompact ? "rounded-full" : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) timer.lap();
      }}
      {...props}
    >
      {children ??
        (isCompact ? <TimerIcon aria-hidden="true" data-slot="timer-icon" /> : labels.lap)}
    </Button>
  );
});

export type TimerLapsProps = Omit<TableHTMLAttributes<HTMLTableElement>, "children">;

const cell = "border-border border-t px-2 py-1.5 text-end font-normal";

/** The laps, newest first, each with its own time and the whole one. Nothing until there is one. */
export const TimerLaps = forwardRef<HTMLTableElement, TimerLapsProps>(function TimerLaps(
  { className, ...props },
  ref,
) {
  const { timer, labels, locale, hasTenths } = useTimerContext("TimerLaps");
  if (timer.laps.length === 0) return null;
  const write = (seconds: number) =>
    formatClock(hasTenths ? seconds : Math.floor(seconds), { tenths: hasTenths });
  const heads = [labels.lap, labels.time, labels.total];
  return (
    <table
      ref={ref}
      data-slot="timer-laps"
      aria-label={labels.laps}
      className={cn("w-full min-w-56 border-collapse text-sm tabular-nums", className)}
      {...props}
    >
      <thead data-slot="timer-laps-head">
        <tr>
          {heads.map((head, index) => (
            <th
              key={head}
              scope="col"
              data-slot="timer-laps-title"
              className={cn(
                "px-2 py-1.5 font-normal text-muted-foreground text-xs",
                index === 0 ? "text-start" : "text-end",
              )}
            >
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody data-slot="timer-laps-body">
        {[...timer.laps].reverse().map(({ number, time, total, rank }) => (
          <tr key={number} data-slot="timer-laps-row" data-rank={rank}>
            <th scope="row" data-slot="timer-laps-number" className={cn(cell, "text-start")}>
              {new Intl.NumberFormat(locale).format(number)}
              {rank ? (
                <span
                  data-slot="timer-laps-rank"
                  className={cn(
                    "ms-2 text-xs",
                    rank === "fastest" ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {labels[rank]}
                </span>
              ) : null}
            </th>
            <td data-slot="timer-laps-time" className={cell}>
              {write(time)}
            </td>
            <td data-slot="timer-laps-total" className={cn(cell, "text-muted-foreground")}>
              {write(total)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
});
