/** What the pointer does with the window of a Chart Brush and its two ends. */
import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { ChartRange } from "../hooks/use-chart-range.js";
import { nearestPlace } from "./chart-brush-math.js";
import type { Rows } from "./chart-brush-rows.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** A press that moves no further than this, in pixels, is a press and drags nothing. */
const STILL = 3;

interface Drag {
  id: number;
  x: number;
  kind: "from" | "to" | "move" | "beside" | "draw";
  /** From the value under the press to the end that it took hold of. */
  grab: number;
  /** The value under the press. */
  pressed: number;
  before: ChartRange;
  /** Whether that ended at the latest row, and so goes on with new ones. */
  atEnd: boolean;
  moved: boolean;
}

const same = (a: ChartRange, b: ChartRange) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

export function useBrushDrag({
  rows,
  domain,
  held,
  disabled,
  onRangeCommitted,
  track,
  inputs,
}: {
  rows: Rows;
  /** The places at the two edges of the track. */
  domain: readonly [number, number];
  /** The first and last row of the window, among the places. */
  held: readonly [number, number];
  disabled: boolean;
  onRangeCommitted: ((range: ChartRange) => void) | undefined;
  track: RefObject<HTMLDivElement | null>;
  inputs: readonly RefObject<HTMLInputElement | null>[];
}) {
  const { places, state } = rows;
  const last = places.length - 1;
  const latest = useRef({ rows, domain, held, onRangeCommitted });
  useBrowserLayoutEffect(() => {
    latest.current = { rows, domain, held, onRangeCommitted };
  });

  /** Moves one end to the row at `at`, and never past the other. */
  const moveEnd = (end: 0 | 1, at: number) => {
    const { rows, held } = latest.current;
    const { places, state, least } = rows;
    const other = places[held[end === 0 ? 1 : 0]] as number;
    let next = at;
    if (end === 0) while (next > 0 && other - (places[next] as number) < least) next--;
    else while (next < places.length - 1 && (places[next] as number) - other < least) next++;
    const value = places[next] as number;
    // Beyond the data, so that the end is the data's own, and new rows are followed.
    state.set(
      end === 0
        ? [next === 0 ? -Infinity : value, state.range?.[1] ?? Infinity]
        : [state.range?.[0] ?? -Infinity, next === places.length - 1 ? Infinity : value],
    );
  };

  const commit = (before: ChartRange) => {
    const now = latest.current.rows.state.range;
    if (!same(before, now)) latest.current.onRangeCommitted?.(now);
  };

  const drag = useRef<Drag | null>(null);
  const waiting = useRef<{ frame: number; step: () => void } | null>(null);
  const flush = () => {
    const step = waiting.current?.step;
    cancelAnimationFrame(waiting.current?.frame ?? 0);
    waiting.current = null;
    if (step) flushSync(step);
  };
  /** The chart follows once a frame, however often the pointer moves. */
  const soon = (step: () => void) => {
    if (waiting.current) waiting.current.step = step;
    else waiting.current = { step, frame: requestAnimationFrame(flush) };
  };

  const valueAt = (clientX: number) => {
    const { left = 0, width = 0 } = track.current?.getBoundingClientRect() ?? {};
    const [a, b] = latest.current.domain;
    return a + Math.min(1, Math.max(0, (clientX - left) / (width || 1))) * (b - a);
  };

  const end = (keep: boolean) => {
    const now = drag.current;
    if (!now) return;
    if (keep) flush();
    else {
      cancelAnimationFrame(waiting.current?.frame ?? 0);
      waiting.current = null;
    }
    drag.current = null;
    window.removeEventListener("keydown", onEscape, true);
    // Without a step of the reader's own it was the data that moved it.
    if (now.moved || now.kind === "beside") commit(now.before);
  };
  // Made once for the listener on the window: it reads nothing but refs.
  const [onEscape] = useState(() => {
    const listen = (event: KeyboardEvent) => {
      const now = drag.current;
      if (event.key !== "Escape" || !now) return;
      // Only the drag goes, and not the dialog around.
      event.preventDefault();
      event.stopPropagation();
      cancelAnimationFrame(waiting.current?.frame ?? 0);
      waiting.current = null;
      drag.current = null;
      window.removeEventListener("keydown", listen, true);
      const { places, state } = latest.current.rows;
      const { before } = now;
      // Back to the stretch that it was, which has gone on with the rows that came meanwhile.
      const on = before && now.atEnd ? (places[places.length - 1] ?? before[1]) - before[1] : 0;
      state.set(before && [before[0] + on, before[1] + on]);
    };
    return listen;
  });

  // What still waits goes with the brush.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, for the clean-up
  useEffect(
    () => () => {
      cancelAnimationFrame(waiting.current?.frame ?? 0);
      window.removeEventListener("keydown", onEscape, true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onEscape is made once
    [],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0 || last < 1 || drag.current) return;
    event.preventDefault();
    const target = event.target as Element;
    const handle = target.closest<HTMLElement>("[data-end]")?.dataset.end;
    const pressed = valueAt(event.clientX);
    const range = state.range;
    const kind: Drag["kind"] =
      handle === "0"
        ? "from"
        : handle === "1"
          ? "to"
          : !range
            ? "draw"
            : target.matches('[data-slot="chart-brush-body"]') ||
                (pressed >= range[0] && pressed <= range[1])
              ? "move"
              : "beside";
    const edge = kind === "from" ? held[0] : kind === "to" ? held[1] : null;
    const grab =
      edge !== null
        ? pressed - (places[edge] as number)
        : kind === "move" && range
          ? pressed - range[0]
          : 0;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      kind,
      grab,
      pressed,
      before: range,
      atEnd: range?.[1] === places[last],
      moved: false,
    };
    if (edge !== null) inputs[kind === "from" ? 0 : 1]?.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    window.addEventListener("keydown", onEscape, true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = drag.current;
    if (!now || event.pointerId !== now.id) return;
    // Taken out of the hand by the app, or let go where nobody told us.
    if (disabled) return end(false);
    if (event.buttons === 0) return end(true);
    if (!now.moved && Math.abs(event.clientX - now.x) <= STILL) return;
    now.moved = true;
    const value = valueAt(event.clientX);
    soon(() => {
      const { places, state } = latest.current.rows;
      if (places.length < 2) return;
      const found = nearestPlace(places, value - now.grab);
      if (now.kind === "from") moveEnd(0, found);
      else if (now.kind === "to") moveEnd(1, found);
      else if (now.kind === "move") state.move(found === 0 ? -Infinity : (places[found] as number));
      else {
        const start = nearestPlace(places, now.pressed);
        const [a, b] = [Math.min(start, found), Math.max(start, found)];
        state.set([
          a === 0 ? -Infinity : (places[a] as number),
          b === places.length - 1 ? Infinity : (places[b] as number),
        ]);
      }
    });
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const now = drag.current;
    if (!now || event.pointerId !== now.id) return;
    // A press beside the window brings its middle there.
    if (!now.moved && now.kind === "beside" && state.range) {
      const half = (state.range[1] - state.range[0]) / 2;
      const found = nearestPlace(places, now.pressed - half);
      waiting.current = {
        frame: 0,
        step: () => latest.current.rows.state.move(places[found] as number),
      };
    }
    end(true);
  };

  return {
    moveEnd,
    commit,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: () => end(false) },
  };
}
