"use client";

import { type RefObject, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useStore } from "../lib/use-store.js";
import { useInView } from "./use-in-view.js";
import { usePageVisible } from "./use-page-visible.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/**
 * What moves in a chart. "change": values move to their new ones. "enter": that, and the chart draws
 * itself in once, when it is first seen. "none": nothing.
 */
export type ChartAnimate = "change" | "enter" | "none";

/** One list for each series, with a value for each row. `null` is a missing one. */
export type ChartValues = readonly (readonly (number | null)[])[];

export interface UseChartMotionOptions {
  /** The plot, or whatever has to be on screen for the entrance to play. */
  ref: RefObject<Element | null>;
  /** What each list of `values` is: the key of its series. */
  series: readonly string[];
  /** What each place in a list is: the id or the label of its row. */
  keys: readonly string[];
  /** Default "change". */
  animate?: ChartAnimate | undefined;
  /** How long a change takes, in milliseconds. Default 200. The entrance always takes 500. */
  duration?: number | undefined;
}

export interface ChartMotion {
  /**
   * The values to draw in this frame: `values` itself unless they move. For the drawing alone. The
   * tooltip, the slider's text and the table keep to `values`.
   */
  values: ChartValues;
  /**
   * How much of the entrance is done, from 0 to 1: the width of the clip over lines and areas, or the
   * height that bars have grown to. 1 on the server and without an entrance.
   */
  reveal: number;
}

/** Above this many marks nothing moves: a slow device would show a stutter, and nobody can follow so many. */
const MOST_MARKS = 1000;
const ENTRANCE = 500;

/** The values on screen and where they are going. At rest `from` is null and `drawn` is `target`. */
interface Move {
  target: ChartValues;
  series: readonly string[];
  keys: readonly string[];
  from: { values: ChartValues; duration: number } | null;
  drawn: ChartValues;
}

const nothing: RefObject<Element | null> = { current: null };
const subscribeToNothing = () => () => {};

const easeOut = (t: number) => 1 - (1 - t) ** 3;

function sameList<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

const sameValues = (a: ChartValues, b: ChartValues) =>
  a === b ||
  (a.length === b.length && a.every((line, s) => sameList(line, b[s] as readonly number[])));

/** Where each of `now` was in `before`, or -1. A name that either has twice says nothing about which is which. */
function places(before: readonly string[], now: readonly string[]): number[] {
  if (sameList(before, now)) return now.map((_, i) => i);
  const indexed = (names: readonly string[]) => {
    const at = new Map<string, number>();
    names.forEach((name, i) => {
      at.set(name, at.has(name) ? -1 : i);
    });
    return at;
  };
  const was = indexed(before);
  const is = indexed(now);
  return now.map((name) => (is.get(name) === -1 ? -1 : (was.get(name) ?? -1)));
}

/** Sets out from what `last` has on screen. What is new, missing or was missing is at its end at once. */
function setOut(
  last: Move,
  target: ChartValues,
  series: readonly string[],
  keys: readonly string[],
  duration: number,
): Move {
  const rows = places(last.keys, keys);
  const lines = places(last.series, series);
  let moves = false;
  const values = target.map((line, s) => {
    const old = last.drawn[lines[s] ?? -1];
    return line.map((value, i) => {
      const was = old?.[rows[i] ?? -1] ?? null;
      if (was === null || was === value || !Number.isFinite(was) || !Number.isFinite(value)) {
        return value;
      }
      moves = true;
      return was;
    });
  });
  if (!moves || !(duration > 0)) return { target, series, keys, from: null, drawn: target };
  return { target, series, keys, from: { values, duration }, drawn: values };
}

function between(from: ChartValues, target: ChartValues, t: number): ChartValues {
  return target.map((line, s) =>
    line.map((to, i) => {
      const was = from[s]?.[i] ?? null;
      if (to === null || was === null || was === to) return to;
      // Not `was + (to - was) * t`: between the two largest numbers the difference is infinite.
      return was * (1 - t) + to * t;
    }),
  );
}

/** Calls `draw` with 0 to 1 over `duration` milliseconds of the browser's frames, however few it has. */
function play(duration: number, draw: (t: number) => void): () => void {
  let start: number | undefined;
  const tick = (now: number) => {
    start ??= now;
    const t = Math.min(1, (now - start) / duration);
    // Asked for first, so that a draw that takes the chart away cancels it.
    if (t < 1) frame = requestAnimationFrame(tick);
    if (t > 0) draw(t);
  };
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

function onScreen(element: Element): boolean {
  const { top, bottom, left, right, width, height } = element.getBoundingClientRect();
  return (
    (width > 0 || height > 0) &&
    bottom > 0 &&
    right > 0 &&
    top < window.innerHeight &&
    left < window.innerWidth
  );
}

/**
 * Moves a chart from its old values to its new ones, and lets it draw itself in once. A value moves when
 * the same row of the same series gets another number; rows and series that come or go are there at once,
 * since a picture between different points would show data that never was. A change during a move sets
 * out from what is on screen. With reduced motion, in a hidden tab and above 1,000 marks nothing moves.
 *
 * Values are whatever the marks are drawn from. Hand it their places in percent, and they also glide when
 * only the axis changes; with the data's own numbers, a mark on its way can lie outside the new axis.
 *
 * The server sends the finished chart. The entrance plays only in a chart that the browser made, or that
 * a server sent and nobody has seen yet, so nothing is hidden if the script never loads.
 */
export function useChartMotion(
  values: ChartValues,
  { ref, series, keys, animate = "change", duration = 200 }: UseChartMotionOptions,
): ChartMotion {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const marks = values.reduce((sum, line) => sum + line.length, 0);
  const still = animate === "none" || reduced || !visible || marks > MOST_MARKS;

  // Null while nothing may move: what comes after it has nothing to move from.
  const [move, setMove] = useState<Move | null>(() =>
    still ? null : { target: values, series, keys, from: null, drawn: values },
  );
  let drawn = values;
  // During render: in an effect, a frame would show the new values before they set out. Values are compared
  // one by one, because charts read them out of their rows again at every render.
  if (still) {
    if (move) setMove(null);
  } else if (!move) {
    setMove({ target: values, series, keys, from: null, drawn: values });
  } else if (
    sameValues(move.target, values) &&
    sameList(move.keys, keys) &&
    sameList(move.series, series)
  ) {
    if (move.from) drawn = move.drawn;
  } else {
    const length = Number.isFinite(duration) ? duration : 0;
    const next = setOut(move, values, series, keys, length);
    setMove(next);
    if (next.from) drawn = next.drawn;
  }

  const from = still ? null : (move?.from ?? null);
  useEffect(() => {
    if (!from) return;
    return play(from.duration, (t) => {
      setMove((now) => {
        if (now?.from !== from) return now;
        if (t >= 1) return { ...now, from: null, drawn: now.target };
        return { ...now, drawn: between(from.values, now.target, easeOut(t)) };
      });
    });
  }, [from]);

  return { values: drawn, reveal: useEntrance(ref, animate === "enter", still) };
}

/**
 * - `look`: a server sent the chart whole. Is it on screen already?
 * - `wait`: not seen yet, and held empty.
 * - `play`, then `done`, for as long as the chart is mounted.
 */
type Phase = "look" | "wait" | "play" | "done";

function useEntrance(ref: RefObject<Element | null>, wanted: boolean, still: boolean): number {
  const fromServer = useStore(
    subscribeToNothing,
    () => false,
    () => true,
  );
  const [phase, setPhase] = useState<Phase>(wanted ? (fromServer ? "look" : "wait") : "done");
  const [share, setShare] = useState(0);
  const inView = useInView(phase === "wait" ? ref : nothing);

  if (phase !== "done" && (still || !wanted)) setPhase("done");
  else if (phase === "wait" && inView) setPhase("play");

  // No dependency list: the plot may come later than the chart, with its data.
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    if (phase !== "look" || !ref.current) return;
    setPhase(onScreen(ref.current) ? "done" : "wait");
  });

  useEffect(() => {
    if (phase !== "play") return;
    return play(ENTRANCE, (t) => {
      setShare(easeOut(t));
      if (t >= 1) setPhase("done");
    });
  }, [phase]);

  // Paper shows every chart, also those that nobody has scrolled to. The page is taken right after the event.
  const held = phase === "wait" || phase === "play";
  useEffect(() => {
    if (!held) return;
    const finish = () => flushSync(() => setPhase("done"));
    window.addEventListener("beforeprint", finish);
    return () => window.removeEventListener("beforeprint", finish);
  }, [held]);

  if (still || !held) return 1;
  return phase === "wait" ? 0 : share;
}
