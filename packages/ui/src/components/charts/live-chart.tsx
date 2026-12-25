"use client";

import { cn } from "cn";
import { Pause, Play } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  memo,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  shownSeries,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useInterval } from "../../hooks/use-interval.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { centredInside, longestText } from "../../lib/chart-axis-math.js";
import { spreadLabels } from "../../lib/chart-layout.js";
import { toneStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { formatTime, readTime, type TimeValue } from "../../lib/chart-time.js";
import {
  colorOf,
  exactFormat,
  type NumericKey,
  type Point,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import {
  agoTicks,
  headOf,
  inOrder,
  type LiveClock,
  nearestTo,
  restingLag,
  startClock,
  tellClock,
  turnClock,
  usualStep,
} from "../../lib/live-chart-math.js";
import { Button, type ButtonProps } from "../ui/button.js";
import type { ChartAnnotation } from "./chart-annotations.js";
import {
  type ChartBaseProps,
  ChartFrame,
  type ChartFrameSeries,
  type ChartFrameText,
  ChartPlot,
} from "./chart-frame.js";
import { ChartPath } from "./chart-lines.js";

// Physical sides: right-auto left-1 left-full ml-(--chart-gutter-end) pl-3 text-left. A plot runs from left to right on every page, and the latest values stand at the ends of its lines.

/** How long the value axis stays as wide as a value that has left the window needs it, or it would pump. */
const REMEMBERED = 10_000;

export interface LiveRowsOptions<T extends object> {
  /** The most rows it keeps. The oldest go first. Default 2000. */
  maxRows?: number | undefined;
  /** At most one render in this many milliseconds, however many rows come. Default 250. */
  every?: number | undefined;
  /** The rows to begin with. */
  initialRows?: readonly T[] | undefined;
}

export interface LiveRows<T extends object> {
  rows: readonly T[];
  /** Adds one row or several. The function stays the same, so a socket's listener can hold it. */
  push: (rows: T | readonly T[]) => void;
  clear: () => void;
}

/**
 * Rows for a Live Chart out of a feed, such as a socket or a poll. The first shows at once, and those that come in quick
 * succession are gathered, so that 500 a second still draw the chart four times.
 */
export function useLiveRows<T extends object>({
  maxRows = 2000,
  every = 250,
  initialRows = [],
}: LiveRowsOptions<T> = {}): LiveRows<T> {
  const [rows, setRows] = useState<readonly T[]>(initialRows);
  const rules = useRef({ maxRows, every });
  useIsomorphicLayoutEffect(() => {
    rules.current = { maxRows, every };
  });
  const waiting = useRef<T[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  useEffect(() => stop, [stop]);

  const push = useCallback((added: T | readonly T[]) => {
    const list = waiting.current;
    // One by one: as arguments of one call a long history would be too many.
    for (const row of Array.isArray(added) ? (added as readonly T[]) : [added as T]) list.push(row);
    // A hidden tab's timers are slow, and a busy feed would fill the memory meanwhile.
    if (list.length > rules.current.maxRows * 2)
      list.splice(0, list.length - rules.current.maxRows);
    if (timer.current !== undefined) return;
    const flush = () => {
      timer.current = undefined;
      const fresh = waiting.current;
      if (fresh.length === 0) return;
      waiting.current = [];
      setRows((before) => [...before, ...fresh].slice(-Math.max(1, rules.current.maxRows)));
      timer.current = setTimeout(flush, rules.current.every);
    };
    flush();
  }, []);
  const clear = useCallback(() => {
    waiting.current = [];
    setRows([]);
  }, []);
  return { rows, push, clear };
}

export interface LiveChartToggleProps extends Omit<ButtonProps, "children"> {
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  /** Default "Pause" and "Play". */
  pauseLabel?: string | undefined;
  playLabel?: string | undefined;
}

/** The Pause and Play button of a Live Chart, for a place of your own or for several charts at once. */
export const LiveChartToggle = forwardRef<HTMLElement, LiveChartToggleProps>(
  function LiveChartToggle(
    { paused, onPausedChange, pauseLabel = "Pause", playLabel = "Play", onClick, ...props },
    ref,
  ) {
    const Icon = paused ? Play : Pause;
    return (
      <Button
        ref={ref}
        data-slot="live-chart-toggle"
        variant="outline"
        size="sm"
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) onPausedChange(!paused);
        }}
      >
        <Icon aria-hidden="true" />
        {paused ? playLabel : pauseLabel}
      </Button>
    );
  },
);

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface LiveChartText extends ChartFrameText {
  /** Above the plot. Default "Live" and "Paused". */
  live: string;
  paused: string;
  /** What has come since the chart was paused. Default "{count} new". */
  newRows: string;
  /** Said when rows come again after a silence. Default "Live again". */
  resumed: string;
  /** The button. Default "Pause" and "Play". */
  pause: string;
  play: string;
  /** A column of the hidden table. Default "Latest". */
  latest: string;
}

const english = {
  live: "Live",
  paused: "Paused",
  newRows: "{count} new",
  resumed: "Live again",
  pause: "Pause",
  play: "Play",
  latest: "Latest",
  series: "Series",
  lowest: "Lowest",
  highest: "Highest",
} satisfies Partial<LiveChartText>;

/** A limit or a stretch of the value axis. */
export type LiveChartAnnotation = Extract<ChartAnnotation, { type: "line" | "band" }> & {
  axis: "value";
};

/** One line: its field, its name, and if you like a colour and a format of its own. */
export type LiveChartSeries<K extends string = string> = Pick<
  ChartFrameSeries<K>,
  "key" | "label" | "color" | "format"
>;

export interface LiveChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "animate"
    | "annotations"
    | "defaultRange"
    | "defaultValue"
    | "guide"
    | "grid"
    | "idKey"
    | "indexAxis"
    | "legendPlacement"
    | "onRangeChange"
    | "onValueChange"
    | "range"
    | "rowWidth"
    | "text"
    | "value"
  > {
  /** The measurements. Those that arrive late are put in their place. `useLiveRows` gathers them from a feed. */
  data: readonly T[];
  /** The field with the time: milliseconds, a Date or ISO text. No two rows have the same. */
  index: TimeKey<T>;
  /** One line each. */
  series: readonly LiveChartSeries<NumericKey<T>>[];
  /** How much time the plot shows, in milliseconds. Default 60000. */
  window?: number | undefined;
  /** Holds the window, to look closer. New rows are gathered meanwhile. */
  paused?: boolean | undefined;
  defaultPaused?: boolean | undefined;
  onPausedChange?: ((paused: boolean) => void) | undefined;
  /**
   * The Pause button above the plot. Default true. What moves by itself needs one, so leave it out only where a
   * LiveChartToggle elsewhere on the page holds this chart.
   */
  showToggle?: boolean | undefined;
  /** Curves in place of straight lines. Default true. */
  smooth?: boolean | undefined;
  /** Fills the space under the lines. Default false. */
  area?: boolean | undefined;
  /**
   * How far the window stays behind the newest row, in milliseconds. Default as long as the lines take to be final: about
   * two rows and no less than 1000. A feed whose rows come unevenly needs more.
   */
  lag?: number | undefined;
  /**
   * After this long without a new row the chart says so and stops. 0 is at once, for a feed that is known to be down.
   * Default 10000, or three rows of a slower feed.
   */
  staleAfter?: number | undefined;
  /** What it says then, before how long ago the last row came. Default "No new data". */
  staleLabel?: string | undefined;
  /** The longest time between two values that a line still bridges, in milliseconds. Default three usual ones. */
  maxGap?: number | undefined;
  /** The most rows it draws. The oldest go first. Default 2000. */
  maxRows?: number | undefined;
  /** Whether the value axis always has zero, or fits the data. Default "zero". */
  baseline?: "zero" | "data" | undefined;
  /** The ends of the value axis. With both it never changes. */
  min?: number | undefined;
  max?: number | undefined;
  /** Default "bottom", below the Pause button. */
  legendPlacement?: "top" | "bottom" | "end" | undefined;
  /** Limits and shaded stretches of the value axis. */
  annotations?: readonly LiveChartAnnotation[] | undefined;
  /** Whether the window glides, or moves a step for each new row, as it does with reduced motion. Default "change". */
  animate?: "change" | "none" | undefined;
  /** Default "Waiting for data". */
  emptyLabel?: string | undefined;
  text?: Partial<LiveChartText> | undefined;
}

export type LiveChartProps<T extends object = object> = LiveChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<LiveChartOwnProps<object>, "index" | "series"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly LiveChartSeries[];
  };

type State = "live" | "paused" | "stale";

interface Place extends Point {
  value: number;
}

/** What a frame needs to move the picture on, without React. */
interface Scene {
  clock: LiveClock | null;
  /** The time at the end of the window as it was drawn, and its place. */
  base: number;
  edge: number;
  /** How many percent of the plot a millisecond is. 0 while nothing glides. */
  pace: number;
  lines: readonly (readonly (Place | null)[])[];
  /** Writes a value of the line at this place in `lines`. */
  write: (line: number, value: number) => string;
  /** When the latest values were written. */
  written: number;
  curve: "smooth" | "linear";
  layer: HTMLElement | null;
  heads: HTMLElement | null;
  plot: HTMLElement | null;
}

/** How far the window has gone since it was drawn, in percent of the plot. */
const shiftOf = ({ clock, base, pace }: Scene) => (clock ? (clock.time - base) * pace : 0);

/** Puts the lines, their ends and the tooltip where they are by now. The numbers change four times a second at most. */
function draw(scene: Scene): void {
  const { layer, heads, plot, lines, edge, curve } = scene;
  if (!layer || !heads) return;
  const shift = shiftOf(scene);
  const height = heads.clientHeight;
  // As high as the reader's text makes them.
  const line = (heads.children[1] as HTMLElement | undefined)?.offsetHeight || 16;
  const now = Date.now();
  const reads = Math.abs(now - scene.written) >= 250;
  if (reads) scene.written = now;
  const ends = lines.map((line) => headOf(line, edge + shift, curve));
  const tops = spreadLabels(
    ends.map((end) => ((end?.y ?? 0) / 100) * height),
    line,
    height,
  );
  const aside = `${round(-shift)}%`;
  layer.style.translate = aside;
  const tooltip = plot?.querySelector<HTMLElement>("[data-slot=live-chart-tooltip-box]");
  if (tooltip) tooltip.style.translate = aside;
  ends.forEach((end, i) => {
    const [dot, label] = [heads.children[2 * i], heads.children[2 * i + 1]] as HTMLElement[];
    if (!dot || !label) return;
    dot.style.visibility = label.style.visibility = end ? "" : "hidden";
    if (!end) return;
    dot.style.left = `${round(end.x - shift)}%`;
    dot.style.top = `${round(end.y)}%`;
    const near = reads ? nearestTo(lines[i] ?? [], edge + shift) : null;
    if (near) (label.lastChild as HTMLElement).textContent = scene.write(i, near.value);
    label.style.top = height ? `${round(tops[i] as number)}px` : `${round(end.y)}%`;
  });
}

const keyframes =
  "@keyframes glowyx-live-chart-pulse{from{transform:scale(1);opacity:.5}75%,to{transform:scale(var(--live-glow));opacity:0}}";

/** The row one is on. It is in the layer that glides, and goes along. */
function Reading() {
  const frame = useChartFrame("LiveChart");
  const { row, own, cursor, show } = useChartActive("LiveChart");
  const { ids, visible, series, values } = frame;
  const index = cursor.index ?? -1;
  const inSight = `${ids[visible[0] ?? -1]} ${visible.length}`;
  const last = useRef({ index, ids, visible, inSight });

  // A pointer that rests would be on the next row as soon as the oldest is gone. The row it chose is what counts. It is
  // asked for twice: right after these effects the cursor goes back to where the keyboard was.
  const wanted = useRef(-1);
  useIsomorphicLayoutEffect(() => {
    const before = last.current;
    last.current = { index, ids, visible, inSight };
    if (before.inSight === inSight || !own || !cursor.byPointer) return;
    // Browsers send a move right before a frame, so it often comes here together with the rows that the frame brings. The
    // pointer was on the picture from before, and its number counts the rows of that. One that rests keeps its own number,
    // which the cursor makes smaller where fewer rows are left.
    const rests = index === Math.min(before.index, visible.length - 1);
    const chosen = before.visible[rests ? before.index : index] ?? -1;
    const at = ids.indexOf(before.ids[chosen] ?? "");
    if (!visible.includes(at)) return cursor.hide();
    wanted.current = at;
    show(at);
  });
  useEffect(() => {
    if (wanted.current < 0) return;
    show(wanted.current);
    wanted.current = -1;
  });

  if (row === null) return null;
  const left = `${round(frame.x(row))}%`;
  return (
    <>
      <span
        data-slot="live-chart-guide"
        className="absolute inset-y-0 w-px -translate-x-1/2 bg-foreground/20 [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{ left }}
      />
      {series.map(({ key, index, hidden, color }) => {
        const value = hidden ? null : (values[index]?.[row] ?? null);
        return value === null ? null : (
          <span
            key={key}
            data-slot="live-chart-active-dot"
            data-series={key}
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
            style={{ ...colorOf(color), left, top: `${round(frame.y(value))}%` }}
          />
        );
      })}
    </>
  );
}

/** The plot, the ends of its lines with the latest values, and the axis below. */
function Drawing({
  scene,
  end,
  span,
  gaps,
  smooth,
  area,
  state,
  glides,
}: {
  scene: Scene;
  /** The time at the end of the window. */
  end: number;
  span: number;
  /** For each series the longest time that its line bridges. */
  gaps: readonly number[];
  smooth: boolean;
  area: boolean;
  state: State;
  glides: boolean;
}) {
  const frame = useChartFrame("LiveChart");
  const { ids, order, values, indexScale, locale } = frame;
  const series = shownSeries(frame, undefined, "LiveChart");
  const curve = smooth ? "smooth" : "linear";
  // They move on their own only when the value axis changes.
  const { values: places } = useChartMotion(
    series.map(({ index }) =>
      order.map((row) => {
        const value = values[index]?.[row] ?? null;
        return value === null ? null : frame.y(value);
      }),
    ),
    {
      ref: frame.plotRef,
      series: series.map(({ key }) => key),
      keys: order.map((row) => ids[row] ?? ""),
      animate: frame.animate,
    },
  );
  const lines = series.map(({ index }, s) => {
    const points: (Place | null)[] = [];
    let last = Number.NEGATIVE_INFINITY;
    order.forEach((row, i) => {
      const y = places[s]?.[i] ?? null;
      const time = indexScale.values[row] ?? null;
      if (y === null || time === null) return;
      if (points.length > 0 && time - last > (gaps[index] ?? 0)) points.push(null);
      points.push({ x: frame.x(row), y, value: values[index]?.[row] ?? 0 });
      last = time;
    });
    return points;
  });
  const edge = indexScale.at(end);
  const pace = (edge - indexScale.at(end - span)) / span;

  const write = (line: number, value: number) => frame.formatValue(value, series[line]?.index);

  const layerRef = useRef<HTMLDivElement>(null);
  const headsRef = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    Object.assign(scene, {
      base: end,
      edge,
      pace: glides ? pace : 0,
      lines,
      write,
      // React has just written those of its own time.
      written: 0,
      curve,
      layer: layerRef.current,
      heads: headsRef.current,
      plot: frame.plotRef.current,
    });
    draw(scene);
  });

  const relative = new Intl.RelativeTimeFormat(locale, { style: "narrow", numeric: "auto" });
  // How long ago is true only while the window moves on. A clock's texts are longer, so there are four at most.
  const every = Math.ceil(frame.indexTicks.length / 4);
  const ticks =
    state === "live"
      ? agoTicks(span).map(({ ago, amount, unit }) => ({
          place: indexScale.at(end - ago),
          text: relative.format(amount, unit),
        }))
      : frame.indexTicks.filter((_, i, all) => (all.length - 1 - i) % every === 0);

  return (
    <>
      <ChartPlot>
        <div
          data-slot="live-chart-window"
          aria-hidden="true"
          className="absolute inset-x-0 -inset-y-4 overflow-hidden [-webkit-mask-image:linear-gradient(to_right,transparent,black_2rem)] [mask-image:linear-gradient(to_right,transparent,black_2rem)]"
        >
          <div ref={layerRef} data-slot="live-chart-layer" className="absolute inset-x-0 inset-y-4">
            {series.map(({ key }, s) => (
              <ChartPath
                key={key}
                series={key}
                points={lines[s]}
                curve={curve}
                area={area ? frame.y(frame.base()) : undefined}
              />
            ))}
            {lines.flatMap((line, s) =>
              line.map((point, i) =>
                // The one at the end of a line has a dot already.
                point && !line[i - 1] && !line[i + 1] && i < line.length - 1 ? (
                  <span
                    key={`${series[s]?.key} ${point.x}`}
                    data-slot="live-chart-point"
                    className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                    style={{
                      ...colorOf(series[s]?.color ?? ""),
                      left: `${round(point.x)}%`,
                      top: `${round(point.y)}%`,
                    }}
                  />
                ) : null,
              ),
            )}
            <Reading />
          </div>
        </div>
      </ChartPlot>
      <div
        ref={headsRef}
        data-slot="live-chart-heads"
        aria-hidden="true"
        className="pointer-events-none relative mt-2 min-h-0 [grid-area:plot]"
      >
        {series.flatMap((item, s) => {
          const head = headOf(lines[s] ?? [], edge, curve);
          const top = `${round(head?.y ?? 0)}%`;
          const color = colorOf(item.color);
          const fades = cn(
            "transition-opacity duration-150 motion-reduce:transition-none",
            item.dimmed && "opacity-20",
          );
          const latest = nearestTo(lines[s] ?? [], edge);
          return [
            <span
              key={`${item.key} dot`}
              data-slot="live-chart-head"
              data-series={item.key}
              className={cn("absolute size-0", fades)}
              style={{ ...color, left: `${round(head?.x ?? 0)}%`, top }}
            >
              {state === "live" && glides ? (
                <span
                  data-slot="live-chart-pulse"
                  className="absolute -inset-1.25 animate-[glowyx-live-chart-pulse_2.4s_ease-out_infinite] rounded-full bg-(--chart-color) opacity-0 [--live-glow:2.6] [.dark_&]:[--live-glow:3.4] motion-reduce:animate-none print:hidden"
                />
              ) : null}
              <span
                data-slot="live-chart-dot"
                className={cn(
                  "absolute -inset-1.25 rounded-full border-2 border-(--chart-color) ring-2 ring-card [print-color-adjust:exact] forced-colors:border-[CanvasText]",
                  state === "paused"
                    ? "bg-card"
                    : "bg-(--chart-color) forced-colors:bg-[CanvasText]",
                )}
              />
            </span>,
            <span
              key={`${item.key} value`}
              data-slot="live-chart-value"
              data-series={item.key}
              dir="ltr"
              className={cn(
                "absolute left-full ml-(--chart-gutter-end) flex w-(--chart-names-end) -translate-y-1/2 items-center gap-1.5 pl-3 text-left font-medium text-foreground tabular-nums leading-4",
                state === "stale" && "text-muted-foreground",
                fades,
              )}
              style={{ ...color, top }}
            >
              {series.length > 1 ? (
                <span
                  data-slot="live-chart-value-mark"
                  className="size-1.5 shrink-0 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                />
              ) : null}
              <bdi data-slot="live-chart-value-text" className="min-w-0 truncate">
                {latest ? write(s, latest.value) : ""}
              </bdi>
            </span>,
          ];
        })}
      </div>
      <div
        data-slot="live-chart-axis"
        aria-hidden="true"
        dir="ltr"
        className="@container relative h-6 text-muted-foreground tabular-nums"
      >
        {ticks.map(({ place, text }, i) => (
          <span
            key={place}
            data-slot="live-chart-axis-label"
            dir="auto"
            className={cn(
              "absolute top-2 whitespace-nowrap leading-4",
              (ticks.length - i) % 2 === 0 && "@max-sm:hidden",
            )}
            style={{ left: `${round(place)}%`, translate: `${centredInside(place)} 0` }}
          >
            {text}
          </span>
        ))}
      </div>
    </>
  );
}

/** How long ago the last row came. It counts by itself. */
function Ago({ since, locale }: { since: number; locale: Intl.LocalesArgument }) {
  const [now, setNow] = useState(Date.now);
  useInterval(() => setNow(Date.now()), 1000, { whenHidden: "pause" });
  const seconds = Math.max(0, Math.round((now - since) / 1000));
  const [size, unit] =
    seconds < 60
      ? ([1, "second"] as const)
      : seconds < 3600
        ? ([60, "minute"] as const)
        : ([3600, "hour"] as const);
  const relative = new Intl.RelativeTimeFormat(locale, { style: "narrow", numeric: "auto" });
  return <>{relative.format(-Math.floor(seconds / size), unit)}</>;
}

/** While nobody sees it the last picture stays, but for paper it still says that it is held or has gone silent. */
const Picture = memo(
  function Picture({ children }: { asleep: boolean; state: State; children: ReactElement }) {
    return children;
  },
  (before, now) => now.asleep && before.state === now.state,
);

const Chart = forwardRef<HTMLElement, ErasedProps>(function LiveChart(
  {
    data,
    index,
    series,
    window: givenSpan = 60_000,
    paused: givenPaused,
    defaultPaused = false,
    onPausedChange,
    showToggle = true,
    smooth = true,
    area = false,
    lag: givenLag,
    staleAfter: givenStale,
    staleLabel = "No new data",
    maxGap,
    maxRows = 2000,
    hiddenSeries,
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    legendPlacement = "bottom",
    emptyLabel = "Waiting for data",
    text: ownText,
    format,
    locale: givenLocale,
    timeZone = "UTC",
    noValueLabel = "No data",
    animate = "change",
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const text = { ...english, ...ownText };
  const span = Math.max(1, givenSpan);
  const [paused, setPaused] = useOwnState(givenPaused, defaultPaused, onPausedChange);
  const reduced = useReducedMotion();
  const still = reduced || animate === "none";

  const figure = useRef<HTMLElement>(null);
  const merged = useMergedRefs(figure, ref);
  const pageVisible = usePageVisible();
  const inView = useInView(figure, { initial: true });
  const awake = pageVisible && inView;

  const fresh = useMemo(
    () =>
      inOrder(
        data,
        (row) => readTime((row as Record<string, TimeValue | undefined>)[index], timeZone),
        maxRows,
      ),
    [data, index, timeZone, maxRows],
  );
  const newest = fresh.times[fresh.times.length - 1] ?? null;
  // While it is held the chart stays with the rows of that moment, also when the feed forgets them.
  const [held, setHeld] = useState<typeof fresh | null>(null);
  const holds = paused && (held !== null || newest !== null);
  if (holds !== (held !== null)) setHeld(holds ? fresh : null);
  const { rows, times } = (holds && held) || fresh;
  const last = times[times.length - 1] ?? null;
  const missed = holds && last !== null ? fresh.times.filter((time) => time > last).length : 0;

  const steps = series.map(({ key }) =>
    usualStep(times.filter((_, i) => readValue(rows[i] as object, key) !== null)),
  );
  const step = Math.max(0, ...steps);
  const lag = givenLag ?? restingLag(step, smooth, span);
  const staleAfter = givenStale ?? Math.max(10_000, step * 3);

  /** The row after which nothing came, and when that was. */
  const [silence, setSilence] = useState<{ after: number; since: number } | null>(null);
  const stale = newest !== null && (silence?.after === newest || !(staleAfter > 0));
  const state: State = holds ? "paused" : stale ? "stale" : "live";
  const running = newest !== null && awake && state === "live" && !still;

  /** The time at the end of the window as React has it. In between, `draw` moves the picture. */
  const [base, setBase] = useState<number | null>(null);
  if (base === null && last !== null) setBase(last - lag);
  else if (base !== null && last === null) setBase(null);
  const end = still ? (last ?? 0) : (base ?? (last ?? 0) - lag);

  // eslint-disable-next-line -- it is made to be changed by every frame, and nothing that React draws depends on it
  const scene = useRef<Scene>({
    clock: null,
    base: 0,
    edge: 100,
    pace: 0,
    lines: [],
    write: String,
    written: 0,
    curve: "smooth",
    layer: null,
    heads: null,
    plot: null,
  }).current;
  const turn = (seconds: number) =>
    scene.clock ? turnClock(scene.clock, Date.now(), seconds, { lag, staleAfter, span }) : end;

  useIsomorphicLayoutEffect(() => {
    if (newest === null) {
      scene.clock = null;
    } else if (scene.clock && newest >= scene.clock.newest) {
      tellClock(scene.clock, newest, Date.now());
    } else {
      scene.clock = startClock(newest, Date.now(), lag);
      if (!holds) setBase(newest - lag);
    }
  }, [newest]);

  // Where it goes on after a rest, and where it stops.
  useIsomorphicLayoutEffect(() => {
    if (!scene.clock) return;
    const time = holds ? scene.clock.time : turn(0);
    if (!running || Math.abs(time - end) > 100) setBase(time);
  }, [running, holds]);

  useFrame((seconds) => {
    const time = turn(seconds);
    // React draws what has come into the window meanwhile.
    if (Math.abs(time - end) >= Math.min(1000, Math.max(100, span / 50))) setBase(time);
    draw(scene);
  }, running);

  useEffect(() => {
    if (newest === null || !(staleAfter < 2 ** 31)) return;
    const timer = setTimeout(
      () => setSilence({ after: newest, since: scene.clock?.arrived ?? Date.now() }),
      staleAfter,
    );
    return () => clearTimeout(timer);
  }, [newest, staleAfter, scene]);

  const { announce, region } = useAnnounce();
  const said = useRef(false);
  // Held or emptied, a silent chart hasn't come back. Neither is news.
  const heard = holds || newest === null ? null : state;
  // biome-ignore lint/correctness/useExhaustiveDependencies: said once, when it changes
  useEffect(() => {
    if (heard === null || (heard === "stale") === said.current) return;
    said.current = heard === "stale";
    announce(said.current ? staleLabel : text.resumed);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [heard]);

  // The rows in the window, one before it for the line to come from, and what the value axis still remembers.
  const from = end - span;
  const first = times.findIndex((time) => time >= from - REMEMBERED);
  const start = first < 0 ? rows.length : Math.max(0, first - 1);
  const drawn = rows.slice(start);
  const drawnTimes = times.slice(start);
  const [off, setOff] = useState(defaultHiddenSeries);
  const hidden = hiddenSeries ?? off;
  const reach = series.flatMap(({ key }) =>
    hidden.includes(key)
      ? []
      : drawn.flatMap((row, i) =>
          (drawnTimes[i] as number) >= from - REMEMBERED ? (readValue(row, key) ?? []) : [],
        ),
  );
  const inside = drawn.flatMap((row, i) => {
    const time = drawnTimes[i] as number;
    return time >= from && time <= end ? [{ row, time }] : [];
  });

  const rowUnit = step > 0 && step < 1000 ? "millisecond" : step < 60_000 ? "second" : "minute";
  const timeText = (time: number) => formatTime(time, rowUnit, locale, timeZone);
  const reads = series.map((item) => {
    const own = drawn.map((row) => readValue(row, item.key));
    const number = exactFormat(own, locale, item.format ?? format);
    const seen = inside.flatMap(({ row }) => readValue(row, item.key) ?? []);
    const write = (value: number | undefined) =>
      value === undefined || !Number.isFinite(value) ? noValueLabel : number.format(value);
    return {
      write,
      latest: write(seen[seen.length - 1]),
      lowest: write(seen.length ? seen.reduce((a, b) => Math.min(a, b)) : undefined),
      highest: write(seen.length ? seen.reduce((a, b) => Math.max(a, b)) : undefined),
    };
  });
  // The room for the values only grows, or the plot would tremble with their digits.
  const needed =
    longestText(reads.flatMap(({ latest, lowest, highest }) => [latest, lowest, highest])) +
    (series.length > 1 ? 2 : 0);
  const [room, setRoom] = useState(needed);
  if (needed > room) setRoom(needed);

  return (
    <Picture asleep={!awake} state={state}>
      <ChartFrame
        {...props}
        ref={merged}
        slot="live-chart"
        data-state={state}
        className={cn(
          // The name of a limit stands over the oldest values, and not over the newest, which one watches.
          "[&_[data-slot=live-chart-annotation-label]]:right-auto [&_[data-slot=live-chart-annotation-label]]:left-1",
          className,
        )}
        data={
          last === null
            ? []
            : [
                ...drawn,
                // The frame shows a part of its rows and no more. These lie outside of the window on either side, so that it
                // is whole while there are few. Three, because a part has to hold as many.
                ...[from - 1000, from - 1001, from - 1002, end + 1000].map((at) => ({
                  [index]: at,
                })),
              ]
        }
        index={index as never}
        indexScale="time"
        range={[from, end]}
        series={series.map((item) => ({
          ...item,
          key: item.key as never,
          ...(stale && !holds ? { color: toneStyle("neutral").color } : {}),
        }))}
        reach={reach}
        swatch={area ? "area" : "line"}
        guide="none"
        activeDots={false}
        indexAxis={{ labels: "none" }}
        legendPlacement={legendPlacement}
        gutters={{ end: room }}
        hiddenSeries={hiddenSeries}
        defaultHiddenSeries={defaultHiddenSeries}
        onHiddenSeriesChange={(keys) => {
          setOff(keys);
          onHiddenSeriesChange?.(keys);
        }}
        cursor={{
          locate: ({ x, width }) => {
            const shift = scene.pace && scene.clock ? scene.clock.time - scene.base : 0;
            const at = from + shift + (x / width) * span;
            let found: number | null = null;
            drawnTimes.forEach((time, row) => {
              if (time < from || time > end) return;
              if (found === null || Math.abs(time - at) < Math.abs((drawnTimes[found] ?? 0) - at)) {
                found = row;
              }
            });
            return found;
          },
        }}
        format={format}
        locale={givenLocale}
        timeZone={timeZone}
        noValueLabel={noValueLabel}
        emptyLabel={emptyLabel}
        animate={animate}
        text={ownText}
        rowText={(row) => (row < drawn.length ? timeText(drawnTimes[row] as number) : "")}
        summaryText={series.map(({ label }, s) => `${label} ${reads[s]?.latest}`).join(", ")}
        table={
          holds
            ? {
                head: [props.indexLabel ?? index, ...series.map(({ label }) => label)],
                rows: inside.map(({ row, time }) => ({
                  header: timeText(time),
                  cells: series.map(
                    ({ key }, s) => reads[s]?.write(readValue(row, key) ?? undefined) ?? "",
                  ),
                })),
              }
            : {
                head: [text.series, text.latest, text.lowest, text.highest],
                rows: series.map(({ label }, s) => ({
                  header: label,
                  cells: [reads[s]?.latest ?? "", reads[s]?.lowest ?? "", reads[s]?.highest ?? ""],
                })),
              }
        }
      >
        <div
          data-slot="live-chart-bar"
          className="flex min-h-5 min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-muted-foreground [grid-area:above]"
        >
          <span data-slot="live-chart-status" className="wrap-anywhere min-w-0 font-medium">
            {state === "paused" ? text.paused : state === "live" ? text.live : staleLabel}
            {state === "stale" && staleAfter > 0 && silence ? (
              <span data-slot="live-chart-ago" className="font-normal tabular-nums">
                {" · "}
                <Ago since={silence.since} locale={locale} />
              </span>
            ) : null}
          </span>
          <span data-slot="live-chart-controls" className="ms-auto flex items-center gap-2">
            {missed > 0 ? (
              <span data-slot="live-chart-missed" className="tabular-nums">
                {fillTemplate(text.newRows, { count: missed })}
              </span>
            ) : null}
            {showToggle ? (
              <LiveChartToggle
                paused={paused}
                onPausedChange={setPaused}
                pauseLabel={text.pause}
                playLabel={text.play}
              />
            ) : null}
          </span>
          {region}
        </div>
        <Drawing
          scene={scene}
          end={end}
          span={span}
          gaps={steps.map((own) => maxGap ?? (own > 0 ? own * 3 : Number.POSITIVE_INFINITY))}
          smooth={smooth}
          area={area}
          state={state}
          glides={!still}
        />
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-live-chart", precedence: "default" }}>{keyframes}</style>
        {children}
      </ChartFrame>
    </Picture>
  );
});

/** A line that moves on by itself as new measurements arrive, at one steady pace, and that can be held. */
export const LiveChart = Chart as unknown as <T extends object>(
  props: LiveChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
