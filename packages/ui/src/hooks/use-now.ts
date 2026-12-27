"use client";

import { useEffect, useMemo, useState } from "react";
import type { PlainDate } from "../lib/date-utils.js";
import {
  dayBounds,
  epochOf,
  type InstantLike,
  localTimeZone,
  type TimeZoneId,
  toWallTime,
} from "../lib/time-zone.js";
import { useStore } from "../lib/use-store.js";

/**
 * How often the time is needed: at each full second, minute or hour, or at midnight where the reader
 * is. A function gets the time and says how many milliseconds later it is needed again.
 */
export type NowRhythm = "second" | "minute" | "hour" | "day" | ((now: number) => number);

export interface UseNowOptions {
  /** Default "minute". */
  every?: NowRhythm | undefined;
  /**
   * The time on the server, for its HTML and until the page is hydrated: an ISO text with its zone,
   * milliseconds or a Date. Pass the same to both. The reader's own clock counts after that.
   */
  now?: InstantLike | null | undefined;
  /** Keeps the time it has. With `now` from the start, that is the time it keeps. Default `false`. */
  paused?: boolean | undefined;
}

export interface UseTodayOptions {
  /** Where it is today. Default: where the reader is, and UTC until the page is hydrated. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for its HTML and until the page is hydrated, as in useNow. */
  now?: InstantLike | null | undefined;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** A clock may be put right by a few milliseconds. More than this, and somebody set it back. */
const SET_BACK = 1000;

/** The milliseconds until the next full hour or the like on the reader's clock. */
function untilNext(now: number, every: NowRhythm): number {
  if (typeof every === "function") {
    const wait = every(now);
    // 0 or less would never let the page rest.
    return Number.isNaN(wait) ? MINUTE : Math.max(16, wait);
  }
  if (every === "day") {
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    return midnight.getTime() - now;
  }
  const step = { second: 1000, minute: MINUTE, hour: HOUR }[every];
  // In India the hour is full when it is half past in UTC.
  const offset = -new Date(now).getTimezoneOffset() * MINUTE;
  return step - ((((now + offset) % step) + step) % step);
}

interface Ticker {
  value: number;
  /** When the value has to change. */
  due: number;
  every: NowRhythm;
  changed: () => void;
}

// One timer for the page, set for the ticker that is due first.
const running = new Set<Ticker>();
let timer: ReturnType<typeof setTimeout> | undefined;
let timerAt = Number.POSITIVE_INFINITY;

/** Sets the timer again. A hidden tab has none. */
function arm(due: number): void {
  clearTimeout(timer);
  timer = undefined;
  timerAt = Number.POSITIVE_INFINITY;
  if (due === timerAt || document.visibilityState === "hidden") return;
  const now = Date.now();
  // Never longer than an hour: a wait of more than 24.8 days would be over at once.
  timerAt = Math.min(due, now + HOUR);
  timer = setTimeout(look, Math.max(0, timerAt - now));
}

/** Gives the time to those that are due, all in one go, and waits for the next. */
function look(): void {
  const now = Date.now();
  let first = Number.POSITIVE_INFINITY;
  for (const ticker of [...running]) {
    if (now >= ticker.due || now < ticker.value - SET_BACK) {
      ticker.value = now;
      ticker.due = now + untilNext(now, ticker.every);
      ticker.changed();
    }
    first = Math.min(first, ticker.due);
  }
  arm(first);
}

function start(ticker: Ticker): void {
  if (running.size === 0) {
    // Timers stand still in a hidden tab, a page kept for Back and a sleeping computer.
    document.addEventListener("visibilitychange", look);
    window.addEventListener("pageshow", look);
    window.addEventListener("focus", look);
  }
  running.add(ticker);
  if (Date.now() >= ticker.due) look();
  else if (ticker.due < timerAt) arm(ticker.due);
}

function stop(ticker: Ticker): void {
  if (!running.delete(ticker) || running.size > 0) return;
  arm(Number.POSITIVE_INFINITY);
  document.removeEventListener("visibilitychange", look);
  window.removeEventListener("pageshow", look);
  window.removeEventListener("focus", look);
}

/**
 * A time that moves on by itself while somebody listens and it isn't paused. Without a value it looks
 * at the clock when it is first read, which no server does: Next.js refuses pages that read the
 * clock while they are made ahead.
 */
function createTicker(value = Number.NaN) {
  const listeners = new Set<() => void>();
  const ticker: Ticker = {
    value,
    due: Number.POSITIVE_INFINITY,
    every: "minute",
    changed: () => {
      for (const listener of listeners) listener();
    },
  };
  const read = () => {
    if (Number.isNaN(ticker.value)) ticker.value = Date.now();
    return ticker.value;
  };
  return {
    read,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Goes on with a rhythm. It counts from the time it shows, so a new function each render delays nothing. */
    run: (every: NowRhythm) => {
      ticker.every = every;
      ticker.due = read() + untilNext(read(), every);
      start(ticker);
      return () => stop(ticker);
    },
  };
}

function useTicker(every: NowRhythm, now: number | null, paused: boolean) {
  const [ticker] = useState(() => createTicker(paused && now !== null ? now : undefined));
  useEffect(() => (paused ? undefined : ticker.run(every)), [ticker, every, paused]);
  return ticker;
}

/**
 * The time in milliseconds since 1970, brought up to date at each full minute, or as often as
 * `every` says. `null` on a server and until the page is hydrated, unless you pass `now`: draw
 * something of the same size for that moment.
 *
 * All pieces on a page share one timer. It rests in a hidden tab, and the time is right in the moment
 * the tab is seen again.
 */
export function useNow(options: UseNowOptions = {}): number | null {
  const { every = "minute", now, paused = false } = options;
  const first = now == null ? null : epochOf(now);
  const ticker = useTicker(every, first, paused);
  return useStore(ticker.subscribe, ticker.read, () => first);
}

interface Day {
  date: PlainDate;
  start: number;
  end: number;
}

/** The day last asked for in each zone: a table of 500 dates asks 500 times for the same one. */
const days = new Map<TimeZoneId, Day>();

function dayAt(now: number, zone: TimeZoneId): Day {
  const kept = days.get(zone);
  if (kept && now >= kept.start && now < kept.end) return kept;
  const date = toWallTime(now, zone).slice(0, 10);
  const { start, end } = dayBounds(date, zone);
  const day = { date, start: Date.parse(start), end: Date.parse(end) };
  days.set(zone, day);
  return day;
}

/**
 * Today as "2026-12-24" in a time zone, or where the reader is. It changes at midnight there, also
 * after a day of 23 or 25 hours. `null` on a server and until the page is hydrated, unless you pass
 * `now`.
 */
export function useToday(options: UseTodayOptions = {}): PlainDate | null {
  const { timeZone, now } = options;
  const first = now == null ? null : epochOf(now);
  const zone = useMemo(() => timeZone ?? localTimeZone(), [timeZone]);
  const everyDay = useMemo(() => (time: number) => dayAt(time, zone).end - time, [zone]);
  const ticker = useTicker(everyDay, first, false);
  return useStore(
    ticker.subscribe,
    () => dayAt(ticker.read(), zone).date,
    // The server's own zone and the reader's differ, so without a zone both take UTC.
    () => (first === null ? null : dayAt(first, timeZone ?? "UTC").date),
  );
}
