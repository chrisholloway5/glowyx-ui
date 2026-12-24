"use client";

import {
  createContext,
  type ForwardedRef,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ChartGroupContext, type ChartGroupValue, useOwnState } from "../../hooks/chart-context.js";
import type { ChartRange } from "../../hooks/use-chart-range.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";

/** What the charts of a group can share. */
export type ChartGroupSync = "cursor" | "range" | "series" | "scale";

export interface ChartGroupOwnProps {
  /**
   * What the charts share: the row one is on, the part of the axis that shows, the series that are switched off, and one
   * value axis for all. Default the first three.
   */
  sync?: readonly ChartGroupSync[] | undefined;
  /** Whether only the chart in use shows its tooltip, or each chart its own. Default "active". */
  tooltip?: "active" | "each" | undefined;
  /** Gives all charts the room of the widest value axis, so that the same day stands below the same day. Default true. */
  align?: boolean | undefined;
  /** The part of the index axis that all charts show, when you hold it. Null is all. */
  range?: ChartRange | undefined;
  defaultRange?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /** The keys of the series that are switched off in every chart, when you hold them. */
  hiddenSeries?: readonly string[] | undefined;
  defaultHiddenSeries?: readonly string[] | undefined;
  onHiddenSeriesChange?: ((keys: readonly string[]) => void) | undefined;
  /** Names the charts as a group for screen readers. Without one it is a plain div. */
  label?: string | undefined;
}

export type ChartGroupProps = ChartGroupOwnProps & PartProps<"div">;

/** What `useChartGroup` answers. */
export interface UseChartGroupReturn {
  /**
   * The row that a chart of the group is on: its text in the index field, also where that is a number ("25"), or
   * milliseconds on an axis of times. Null while none is.
   */
  index: string | number | null;
  /** Puts the charts on a row, as a list does whose line is pointed at, and with null takes it back. It never changes. */
  setIndex(index: string | number | null): void;
  /** The part of the index axis that shows, or null for all. */
  range: ChartRange;
  setRange(range: ChartRange): void;
  /** The keys of the series that are switched off. */
  hiddenSeries: readonly string[];
  setHiddenSeries(keys: readonly string[]): void;
}

type Store = ChartGroupValue["store"];

interface Shared extends Omit<UseChartGroupReturn, "index" | "setIndex"> {
  store: Store;
}
const SharedContext = createContext<Shared | null>(null);

/** Outside of React's state: a moving pointer draws the guides and the tooltips, and no group. */
function createStore(): Store {
  const listeners = new Set<() => void>();
  // One chart can have the focus and another one the pointer. When the later one is left, the earlier one counts again.
  const used = new Map<string, string | number>();
  let now: ReturnType<Store["get"]> = null;
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => now,
    set(chart, at) {
      used.delete(chart);
      if (at !== null) used.set(chart, at);
      const last = [...used].pop();
      if (now?.chart === last?.[0] && now?.at === last?.[1]) return;
      now = last ? { chart: last[0], at: last[1] } : null;
      for (const listener of [...listeners]) listener();
    },
  };
}

/** For charts that keep their cursor to themselves. */
const silent: Store = { subscribe: () => () => {}, get: () => null, set: () => {} };
const none: readonly string[] = [];
const usual: readonly ChartGroupSync[] = ["cursor", "range", "series"];

type Needs = Parameters<NonNullable<ChartGroupValue["report"]>>[1];

/** The widest axis, and the lowest and the highest value, of all charts. The same object until one of them changes. */
function useLeast() {
  const all = useRef(new Map<string, NonNullable<Needs>>()).current;
  const [least, setLeast] = useState({ gutter: 0, low: 0, high: 0 });
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const report = useRef((chart: string, needs: Needs) => {
    if (needs) all.set(chart, needs);
    else all.delete(chart);
    const list = [...all.values()];
    if (list.length === 0) return;
    const next = {
      gutter: Math.max(...list.map(({ gutter }) => gutter)),
      low: Math.min(...list.map(({ domain }) => domain[0])),
      high: Math.max(...list.map(({ domain }) => domain[1])),
    };
    setLeast((now) =>
      now.gutter === next.gutter && now.low === next.low && now.high === next.high ? now : next,
    );
  }).current;
  return { ...least, report };
}

/**
 * Ties the charts inside it together: one cursor, one range, one legend and, if you like, one value axis. It has no look:
 * lay the charts out with `className`.
 */
export const ChartGroup = forwardRef<HTMLElement, ChartGroupProps>(function ChartGroup(
  {
    sync = usual,
    tooltip = "active",
    align = true,
    range: givenRange,
    defaultRange = null,
    onRangeChange,
    hiddenSeries: givenHidden,
    defaultHiddenSeries = none,
    onHiddenSeriesChange,
    label,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const [range, askRange] = useOwnState(givenRange, defaultRange, onRangeChange);
  const [hiddenSeries, askHidden] = useOwnState(
    givenHidden,
    defaultHiddenSeries,
    onHiddenSeriesChange,
  );
  const setRange = useStableCallback(askRange);
  const setHiddenSeries = useStableCallback(askHidden);
  const { report, ...least } = useLeast();

  const cursors = sync.includes("cursor");
  // A new store each time, or one would keep the row of a chart that was left while the cursor wasn't shared.
  const cursor = useMemo(() => (cursors ? createStore() : silent), [cursors]);
  const ranges = sync.includes("range");
  const series = sync.includes("series");
  // Undefined where it isn't shared: a change of it then draws nothing.
  const gutter = align ? least.gutter : undefined;
  const scale = sync.includes("scale");
  const low = scale ? least.low : undefined;
  const high = scale ? least.high : undefined;

  // Kept while nothing changes: with every new one all charts draw again.
  const value = useMemo<ChartGroupValue>(
    () => ({
      store: cursor,
      tooltip,
      ...(ranges ? { range, onRangeChange: setRange } : {}),
      ...(series ? { hiddenSeries, onHiddenSeriesChange: setHiddenSeries } : {}),
      least: { gutter, reach: low === undefined || high === undefined ? undefined : [low, high] },
      report,
    }),
    [
      cursor,
      tooltip,
      ranges,
      range,
      setRange,
      series,
      hiddenSeries,
      setHiddenSeries,
      gutter,
      low,
      high,
      report,
    ],
  );
  const shared = useMemo<Shared>(
    () => ({ store: cursor, range, setRange, hiddenSeries, setHiddenSeries }),
    [cursor, range, setRange, hiddenSeries, setHiddenSeries],
  );

  const named = label ?? props["aria-label"] ?? props["aria-labelledby"];
  return usePart(
    "div",
    "chart-group",
    // Where the pointer or the focus is, the guide is stronger. The others only follow.
    "[&_figure:not(:hover,:focus-within)_[data-slot$=-active-dot]]:shadow-none [&_figure:not(:hover,:focus-within)_[data-slot$=-band]]:opacity-50 [&_figure:not(:hover,:focus-within)_[data-slot$=-guide]]:opacity-50",
    {
      ...props,
      children: (
        <SharedContext.Provider value={shared}>
          <ChartGroupContext.Provider value={value}>{children}</ChartGroupContext.Provider>
        </SharedContext.Provider>
      ),
    },
    ref,
    { "aria-label": label, role: named ? "group" : undefined },
  );
});

/**
 * What the charts of the group around it share, for a legend, a list or a map beside them. A component that calls it
 * renders with every row that the cursor crosses: keep it a small one.
 */
export function useChartGroup(): UseChartGroupReturn {
  const shared = useContext(SharedContext);
  if (!shared) throw new Error("useChartGroup has to be called inside a ChartGroup.");
  const { store, ...rest } = shared;
  const id = useId();
  const now = useSyncExternalStore(store.subscribe, store.get, silent.get);
  const setIndex = useStableCallback((index: string | number | null) => store.set(id, index));
  useEffect(() => () => store.set(id, null), [store, id]);
  return { ...rest, index: now?.at ?? null, setIndex };
}
