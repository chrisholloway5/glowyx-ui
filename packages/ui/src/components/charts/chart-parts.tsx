"use client";

import { cn } from "cn";
import type {
  ChangeEvent,
  CSSProperties,
  FocusEvent,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import {
  barFills,
  colorOf,
  fitStride,
  indexAt,
  labelledIndices,
  labelSlot,
  lineDashes,
  niceTicks,
  serverStride,
  xPercent,
  yPercent,
} from "../../lib/chart-utils.js";
import { popupClasses } from "../../lib/popup-styles.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const subscribeNothing = () => () => {};

/** locale ?? ("en-US" until hydration ends, then undefined): the server's and the first client render agree. */
export function useChartLocale(locale: Intl.LocalesArgument | undefined): Intl.LocalesArgument {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return locale ?? (hydrated ? undefined : "en-US");
}

export interface ChartSeriesView {
  key: string;
  label: string;
  /** Already resolved: the series' own colour, or its default from the colour list. */
  color: string;
}

/** The series' line sample (lineDashes) or fill (barFills), aria-hidden. Its data-slot is "line-chart-swatch" or "bar-chart-swatch". */
export function ChartSwatch({
  swatch,
  index,
  color,
}: {
  swatch: "line" | "bar";
  index: number;
  color: string;
}) {
  if (swatch === "line") {
    return (
      <svg
        aria-hidden="true"
        data-slot="line-chart-swatch"
        viewBox="0 0 16 2"
        className="block h-0.5 w-4 shrink-0 overflow-visible stroke-(--chart-color) forced-colors:stroke-[CanvasText]"
        style={colorOf(color)}
      >
        <line
          x1="0"
          y1="1"
          x2="16"
          y2="1"
          strokeWidth="2"
          strokeDasharray={lineDashes[index % 5] || undefined}
          strokeLinecap={index % 5 === 2 ? "round" : "butt"}
        />
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      data-slot="bar-chart-swatch"
      className={cn(
        "size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
        barFills[index % 3],
      )}
      style={colorOf(color)}
    />
  );
}

/** A ul of swatches and names, aria-hidden, wrapping long names; slot is its data-slot, e.g. "bar-chart-legend". */
export function ChartLegend({
  slot,
  series,
  swatch,
}: {
  slot: string;
  series: readonly ChartSeriesView[];
  swatch: "line" | "bar";
}) {
  return (
    <ul
      aria-hidden="true"
      data-slot={slot}
      className="flex list-none flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground"
    >
      {series.map((item, index) => (
        <li key={item.key} data-slot={`${slot}-item`} className="flex min-w-0 items-center gap-1.5">
          <ChartSwatch swatch={swatch} index={index} color={item.color} />
          <span data-slot={`${slot}-label`} className="min-w-0 wrap-break-word">
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface ChartMarksView {
  /**
   * The row the cursor or pointer is on, or null. A mark drawn only while there is one takes
   * `pointer-events-none`: removed from under the mouse, it would hide from React that the mouse then left.
   */
  active: number | null;
  /** y in percent from the top. */
  ticks: readonly { value: number; y: number }[];
  /** Percent from the top. */
  y(value: number): number;
  /** xPercent(index, rows.length, mode). */
  x(index: number): number;
}

export interface CartesianChartProps {
  chart: "line-chart" | "bar-chart";
  mode: "point" | "band";
  label: string;
  description?: string | undefined;
  descriptionId: string;
  rows: readonly string[];
  series: readonly ChartSeriesView[];
  values: readonly (readonly (number | null)[])[];
  formatValue(value: number): string;
  /** The texts of the axis's ticks, whose digits follow the step between them. */
  formatTicks(ticks: readonly number[]): readonly string[];
  legend: boolean;
  swatch: "line" | "bar";
  indexLabel: string;
  noValueLabel: string;
  emptyLabel: string;
  children(view: ChartMarksView): ReactNode;
}

/** Keys that never bring a hidden tooltip back. */
const IGNORED_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta", "Escape"];

/** What opens over a page and takes the focus. */
const LAYERS = "dialog, [role=dialog], [role=alertdialog], [role=menu]";

/** The data cursor's state: which row shows, and the events that move it (design §5.1). */
function useChartCursor(
  rows: readonly string[],
  labelsKey: string,
  mode: "point" | "band",
  plotRef: RefObject<HTMLDivElement | null>,
) {
  const count = rows.length;
  /** The row the slider is on. It outlasts the focus, so a keyboard reader comes back to their place. */
  const [selected, setSelected] = useState<number | null>(null);
  /** The row a pointer is on, until it leaves. It counts before the slider's. */
  const [pointed, setPointed] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [touch, setTouch] = useState(false);
  const mouseOver = useRef(false);
  const focused = useRef(false);
  /** The label of the row that the focus last left. */
  const left = useRef<string | null>(null);
  /** Whether it was the window that lost the focus. The page may have been scrolled since, and must stay there. */
  const windowLeft = useRef(false);
  /** Whether this visit to the chart has already kept an Escape. */
  const escaped = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Rows can shrink under a selected one: the cursor stays on a row that exists.
  const chosen = pointed ?? selected;
  const index = chosen === null ? null : Math.min(chosen, count - 1);
  const active = shown ? index : null;
  const showing = active !== null;

  // The server's slider works before React is there. Somebody who is on it by then keeps their row, and sees it.
  useBrowserLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || (input.getRootNode() as Document | ShadowRoot).activeElement !== input) return;
    focused.current = true;
    setSelected(Number(input.value));
    setShown(true);
  }, []);

  // Other rows while the focus is away: the reader's row is the one with the label they left. Without it, or with
  // several, they start at the latest again. The labels come out of the key, which changes when one of them does;
  // the array is often a new one with the same labels.
  useEffect(() => {
    if (focused.current || left.current === null) return;
    const labels = labelsKey.split("\u0000").slice(1);
    const at = labels.indexOf(left.current);
    setSelected(at < 0 || labels.lastIndexOf(left.current) !== at ? null : at);
  }, [labelsKey]);

  // A pointer can show the tooltip while focus is anywhere, so Escape is heard on the window. That press only
  // hides the tooltip: stopped there while capturing, it never reaches a dialog around the chart, not even a
  // Radix one, which captures on the document, and prevented, it doesn't close a native one. A visit keeps one
  // press only: a drifting mouse brings the tooltip straight back, and the next press must still reach the dialog.
  useEffect(() => {
    if (!showing) return;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      // An Escape that ends text composition belongs to the input method.
      if (event.key !== "Escape" || event.isComposing) return;
      setShown(false);
      if (escaped.current) return;
      escaped.current = true;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [showing]);

  // A tapped tooltip outlasts the finger, until a press elsewhere, or until a dialog or menu that opens over the
  // chart takes the focus: left behind it, the tooltip would take its first Escape.
  useEffect(() => {
    if (!touch || !shown) return;
    const onElsewhere = ({ type, target }: Event) => {
      const plot = plotRef.current;
      if (target instanceof Node && plot?.contains(target)) return;
      if (type === "focusin") {
        // A popup that this tap closes gives the focus back to its button, so focus elsewhere counts only in a
        // layer without the chart. A tap inside a dialog focuses the dialog itself, which has the chart in it.
        const layer = target instanceof Element ? target.closest(LAYERS) : null;
        if (!layer || layer.contains(plot)) return;
      }
      setPointed(null);
      setShown(false);
      setTouch(false);
    };
    document.addEventListener("pointerdown", onElsewhere);
    document.addEventListener("focusin", onElsewhere);
    return () => {
      document.removeEventListener("pointerdown", onElsewhere);
      document.removeEventListener("focusin", onElsewhere);
    };
  }, [touch, shown, plotRef]);

  const select = (next: number) => {
    setSelected(next);
    setPointed(null);
    setShown(true);
  };
  const leave = () => {
    setPointed(null);
    setShown(false);
    setTouch(false);
  };

  const track = (event: PointerEvent<HTMLElement>) => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || !(rect.width > 0)) return;
    const isTouch = event.pointerType === "touch";
    // A mouse that was elsewhere starts a visit. One already here does not.
    if (!isTouch && !mouseOver.current) escaped.current = false;
    mouseOver.current = !isTouch;
    setTouch(isTouch);
    setPointed(indexAt((event.clientX - rect.left) / rect.width, count, mode));
    setShown(true);
  };

  return {
    index,
    active,
    plot: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "touch") return;
        // A finger's visit starts where it lands, however far it slides.
        escaped.current = false;
        track(event);
      },
      onPointerMove: track,
      onPointerLeave: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === "touch") return;
        mouseOver.current = false;
        // With the focus here the tooltip goes back to the slider's own row.
        if (focused.current) setPointed(null);
        else leave();
      },
      // The finger is scrolling the page after all, and no press elsewhere may follow to hide the tooltip.
      onPointerCancel: () => {
        mouseOver.current = false;
        leave();
      },
    },
    input: {
      ref: inputRef,
      onFocus: ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
        focused.current = true;
        // Firefox leaves a chart that is partly in view as it is. The input's scroll margin holds the x axis and the
        // ring. jsdom has no scrollIntoView.
        if (!windowLeft.current)
          currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        escaped.current = false;
        // A tooltip that a pointer shows gives the slider its row. Otherwise it is where it was left, or on the latest.
        const row = shown ? index : selected;
        select(Math.min(row ?? count - 1, count - 1));
        if (!shown) setTouch(false);
      },
      onBlur: ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
        focused.current = false;
        left.current = rows[Math.min(selected ?? count, count - 1)] ?? null;
        const root = currentTarget.getRootNode() as Document | ShadowRoot;
        windowLeft.current = root.activeElement === currentTarget;
        // A tap on the plot takes the focus from the slider, and must not take its own tooltip with it.
        if (!mouseOver.current && !touch) setShown(false);
      },
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        escaped.current = false;
        select(Math.min(count - 1, Math.max(0, Number(event.target.value))));
      },
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        // From here on the keyboard has the tooltip, so it goes when the focus does.
        setTouch(false);
        if (IGNORED_KEYS.includes(event.key)) return;
        escaped.current = false;
        if (event.key === "PageUp" || event.key === "PageDown") {
          event.preventDefault();
          const step = Math.max(1, Math.round(count / 10));
          const from = index ?? count - 1;
          const next = event.key === "PageUp" ? from + step : from - step;
          select(Math.min(count - 1, Math.max(0, next)));
          return;
        }
        setShown(true);
      },
    },
  };
}

/**
 * How far to move a label that starts at `at` percent of the x axis: back by half its width, or by what keeps it
 * between the axis's edges, which only the first and the last label that show ever need. The axis is as wide as the
 * chart, less the gutter.
 */
const centredInside = (at: number) => {
  const axis = "(100cqi - var(--chart-gutter))";
  return `max(${axis} * ${-at / 100}, min(-50%, ${axis} * ${1 - at / 100} - 100%))`;
};

/** Everything inside a Line or vertical Bar root: legend, plot, x axis, description and table, or emptyLabel alone. */
export function CartesianChart(props: CartesianChartProps) {
  const { chart, rows, values, emptyLabel } = props;
  const finite = values.flatMap((line) =>
    line.slice(0, rows.length).filter((value): value is number => value !== null),
  );
  if (finite.length === 0) {
    return (
      <div
        data-slot={`${chart}-plot`}
        className="wrap-anywhere relative flex min-h-0 flex-1 items-center justify-center text-center text-muted-foreground text-sm"
      >
        {emptyLabel}
      </div>
    );
  }
  // A component of its own, so the cursor starts afresh when the data returns: an emptied chart takes its input
  // and plot away with no blur or pointer leave to reset them.
  return <DrawnChart {...props} finite={finite} />;
}

function DrawnChart({
  finite,
  chart,
  mode,
  label,
  description,
  descriptionId,
  rows,
  series,
  values,
  formatValue,
  formatTicks,
  legend,
  swatch,
  indexLabel,
  noValueLabel,
  children,
}: CartesianChartProps & { finite: readonly number[] }) {
  const count = rows.length;
  const plotRef = useRef<HTMLDivElement>(null);
  const axisRef = useRef<HTMLDivElement>(null);
  // A stride counts only for the labels it was measured on: other rows start from the server's.
  const labelsKey = [mode, ...rows].join("\u0000");
  const cursor = useChartCursor(rows, labelsKey, mode, plotRef);
  const [measured, setMeasured] = useState<{ key: string; stride: number } | null>(null);
  const stride = measured?.key === labelsKey ? measured.stride : null;

  const valueAt = (seriesIndex: number, row: number) => values[seriesIndex]?.[row] ?? null;

  // Before the browser paints, or new rows would show a frame with the server's labels first.
  useBrowserLayoutEffect(() => {
    const axis = axisRef.current;
    if (!axis || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const widths = Array.from(axis.children, (item) => item.scrollWidth);
      const next = fitStride(widths, axis.clientWidth, mode);
      if (next === null) return;
      // The same answer keeps the same object, so a new width that changes nothing draws nothing.
      setMeasured((last) =>
        last?.key === labelsKey && last.stride === next ? last : { key: labelsKey, stride: next },
      );
    };
    // A browser calls this once on observe, so the labels are measured without reading layout elsewhere.
    const observer = new ResizeObserver((entries) => {
      // A label alone waits for the next frame: in this one its size may change again, which browsers report as an error.
      if (entries.some(({ target }) => target === axis)) flushSync(measure);
      else measure();
    });
    observer.observe(axis);
    // Their text can get wider without the axis, by a font that comes late or a visitor's own letter spacing.
    for (const label of axis.children) observer.observe(label);
    return () => observer.disconnect();
  }, [mode, labelsKey]);

  // Both props stay the same while only the cursor moves, so a pointer's every move builds no number format.
  const { ticks, tickTexts } = useMemo(() => {
    const ticks = niceTicks(Math.min(...finite), Math.max(...finite));
    return { ticks, tickTexts: formatTicks(ticks) };
  }, [finite, formatTicks]);
  const lo = ticks[0] as number;
  const hi = ticks[ticks.length - 1] as number;
  const y = (value: number) => yPercent(value, lo, hi);
  const x = (row: number) => xPercent(row, count, mode);
  const gutter = `calc(${Math.max(...tickTexts.map((text) => text.length)) + 1}ch + 0.5rem)`;
  const view: ChartMarksView = {
    active: cursor.active,
    ticks: ticks.map((value) => ({ value, y: y(value) })),
    y,
    x,
  };

  const currentStride = stride ?? serverStride(count);
  const labelled = new Set(labelledIndices(count, currentStride));
  const current = cursor.index ?? count - 1;
  const textAt = (row: number) =>
    series
      .map((item, s) => {
        const value = valueAt(s, row);
        return `${item.label} ${value === null ? noValueLabel : formatValue(value)}`;
      })
      .join(", ");

  const tipX = cursor.active === null ? 0 : x(cursor.active);
  const tipSide = tipX < 50 ? "right" : "left";
  // Half a band, and half of the group of bars in it, which are 3rem wide at most. A line has neither.
  const halfBand = mode === "band" ? `${50 / count}cqi` : "0px";
  const halfBars =
    mode === "band"
      ? `min(${40 / count}cqi, ${series.length * 1.5}rem + ${series.length - 1}px)`
      : "0px";

  return (
    <>
      {legend ? <ChartLegend slot={`${chart}-legend`} series={series} swatch={swatch} /> : null}
      <div
        ref={plotRef}
        data-slot={`${chart}-plot`}
        // A finger that slides sideways moves the cursor, and not a drawer around the chart.
        data-base-ui-swipe-ignore="x"
        className="@container relative mt-2 ml-(--chart-gutter) min-h-0 flex-1 touch-pan-y touch-pinch-zoom rounded-md has-[input:focus-visible]:outline-hidden has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring"
        style={{ "--chart-gutter": gutter } as CSSProperties}
        {...cursor.plot}
      >
        <div
          aria-hidden="true"
          data-slot={`${chart}-y-axis`}
          className="pointer-events-none absolute inset-y-0 right-full w-(--chart-gutter)"
        >
          {view.ticks.map((tick, i) => (
            <span
              key={tick.value}
              data-slot={`${chart}-tick`}
              className="absolute inset-x-0 pr-2 text-right text-muted-foreground tabular-nums whitespace-nowrap"
              style={{ top: `${tick.y}%`, translate: "0 -50%" }}
            >
              {/* A right-to-left page would move a minus sign to the number's other end. */}
              <bdi>{tickTexts[i]}</bdi>
            </span>
          ))}
        </div>
        {children(view)}
        {/* As large as the plot, so that focus scrolls all of it into view, with the x axis below. Unseen: the plot draws the ring. */}
        <input
          type="range"
          dir="ltr"
          data-slot={`${chart}-cursor`}
          className="pointer-events-none absolute inset-0 m-0 size-full scroll-mt-1 scroll-mb-8 opacity-0 outline-none"
          aria-label={label}
          aria-describedby={description ? descriptionId : undefined}
          aria-valuetext={`${rows[current]}: ${textAt(current)}`}
          min={0}
          max={count - 1}
          step={1}
          value={current}
          {...cursor.input}
        />
        {cursor.active === null ? null : (
          <div
            aria-hidden="true"
            data-slot={`${chart}-tooltip`}
            data-side={tipSide}
            className={cn(
              "pointer-events-none absolute top-0 z-10 w-max max-w-[min(16rem,100%)] rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground wrap-break-word",
              popupClasses.shadow,
              "data-[side=right]:left-(--chart-near) data-[side=right]:translate-x-(--chart-clear)",
              "data-[side=left]:right-(--chart-near) data-[side=left]:translate-x-[calc(-1*var(--chart-clear))]",
            )}
            style={
              {
                // Beside the point or the bars, from the plot's edge on the other side. `cqi` is of the plot's width.
                "--chart-near": `calc(${tipSide === "right" ? tipX : 100 - tipX}cqi + ${halfBars} + 0.75rem)`,
                // And on to the edge of their band, but no further than 0.75rem, or it would stand by the next bars.
                // Its own width is 100%: where it has no room, it comes back over the bars, up to the plot's edge.
                "--chart-clear": `min(${halfBand} - ${halfBars}, 0.75rem, 100cqi - var(--chart-near) - 100%)`,
              } as CSSProperties
            }
          >
            <div data-slot={`${chart}-tooltip-title`} className="font-medium">
              {rows[cursor.active]}
            </div>
            <div data-slot={`${chart}-tooltip-list`} className="mt-1.5 flex flex-col gap-1">
              {series.map((item, s) => {
                const value = valueAt(s, cursor.active as number);
                return (
                  <div
                    key={item.key}
                    data-slot={`${chart}-tooltip-row`}
                    className="flex items-center justify-between gap-4"
                  >
                    <span
                      data-slot={`${chart}-tooltip-name`}
                      className="flex min-w-0 items-center gap-1.5"
                    >
                      <ChartSwatch swatch={swatch} index={s} color={item.color} />
                      <span
                        data-slot={`${chart}-tooltip-label`}
                        className="min-w-0 wrap-break-word"
                      >
                        {item.label}
                      </span>
                    </span>
                    <span data-slot={`${chart}-tooltip-value`} className="text-end tabular-nums">
                      {value === null ? noValueLabel : <bdi>{formatValue(value)}</bdi>}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div
        ref={axisRef}
        aria-hidden="true"
        data-slot={`${chart}-x-axis`}
        data-measured={stride === null ? undefined : ""}
        className="relative ml-(--chart-gutter) h-4 shrink-0"
        style={
          {
            "--chart-gutter": gutter,
            "--chart-label-slot": labelSlot(count, currentStride, mode),
          } as CSSProperties
        }
      >
        {rows.map((row, i) => {
          const at = x(i);
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
              key={i}
              data-slot={`${chart}-x-label`}
              data-hidden={labelled.has(i) ? undefined : ""}
              className={cn(
                "absolute top-0 max-w-[calc(100%*var(--chart-label-slot)-8px)] translate-x-(--chart-x) truncate whitespace-nowrap text-muted-foreground",
                !labelled.has(i) && "invisible",
              )}
              style={
                {
                  left: `${at}%`,
                  "--chart-x": centredInside(at),
                } as CSSProperties
              }
            >
              {row}
            </span>
          );
        })}
      </div>
      {description ? (
        <p data-slot={`${chart}-description`} id={descriptionId} className="sr-only">
          {description}
        </p>
      ) : null}
      {/* A table never shrinks below its content, so the box around it does the hiding. */}
      <div data-slot={`${chart}-table`} className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{indexLabel}</th>
              {series.map((item) => (
                <th key={item.key} scope="col">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
              <tr key={i}>
                <th scope="row">{row}</th>
                {series.map((item, s) => {
                  const value = valueAt(s, i);
                  return (
                    <td key={item.key}>{value === null ? noValueLabel : formatValue(value)}</td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
