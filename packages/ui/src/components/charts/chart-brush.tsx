"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useContext,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { ChartContext } from "../../hooks/chart-context.js";
import type { ChartRange } from "../../hooks/use-chart-range.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useBrushDrag } from "../../lib/chart-brush-drag.js";
import { brushKey, heldPlaces, presetPlaces } from "../../lib/chart-brush-math.js";
import { ChartBrushPreview } from "../../lib/chart-brush-preview.js";
import { type Rows, rowsOfChart, useOwnRows } from "../../lib/chart-brush-rows.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import { type ChartSeries, type LabelKey, type NumericKey, round } from "../../lib/chart-utils.js";
import { SegmentedControl, SegmentedControlItem } from "../ui/segmented-control.js";

// The places are percent from the left: a plot is never mirrored, nor is its brush.

/** Where the rows are and what they are called, for a brush or presets without a chart around them. */
export interface ChartBrushRowsProps<T extends object = object> {
  /** The rows, without a chart around it. Default none. */
  data?: readonly T[] | undefined;
  /** The field that names the rows, without a chart around it. Default none. */
  index?: LabelKey<T> | undefined;
  /** What the field is. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** The stretch that shows, without a chart around it. With it, it changes only through this prop. Default its own. */
  range?: ChartRange | undefined;
  /** The stretch to begin with. Default `null`, all. */
  defaultRange?: ChartRange | undefined;
  /** The stretch that is wanted: by the reader, or because the data moved on. Default none. */
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /** The clock that times are cut and written on. Default "UTC". */
  timeZone?: string | undefined;
  /** The language of dates and numbers. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export interface ChartBrushLabels {
  /** Said without a chart around it, once the stretch rests. Default "Showing {from} to {to}, {count} of {total}". */
  showing: (from: string, to: string, count: string, total: string) => string;
}

export interface ChartBrushOwnProps<T extends object = object> extends ChartBrushRowsProps<T> {
  /** The lines or bars of the overview, without a chart around it. Default none. */
  series?: readonly ChartSeries<NumericKey<T>>[] | undefined;
  /** How the overview is drawn. Default "line". */
  preview?: "line" | "bar" | "none" | undefined;
  /** The name of the two sliders together. Default "Range of" and the chart's name, or "Range". */
  label?: string | undefined;
  /** The name of the slider for the first row. Default "Start". */
  fromLabel?: string | undefined;
  /** The name of the slider for the last row. Default "End". */
  toLabel?: string | undefined;
  /** Called once a drag is let go of, and after each key, when the stretch has changed. Default none. */
  onRangeCommitted?: ((range: ChartRange) => void) | undefined;
  /** The shortest stretch without a chart around it, in steps from row to row: 2 is three rows. Default 2. */
  minSpan?: number | undefined;
  /** How high the overview is. Default "md". */
  size?: "sm" | "md" | undefined;
  /** Can be read but not moved. Default false. */
  disabled?: boolean | undefined;
  /** The words, for another language. Default English. */
  labels?: Partial<ChartBrushLabels> | undefined;
}
export type ChartBrushProps<T extends object = object> = ChartBrushOwnProps<T> &
  Omit<PartProps<"div">, "children" | "defaultValue">;

export interface ChartRangeOption {
  label: string;
  /** So many rows counted back from the latest, or days on an axis of times. `null` is all. */
  value: number | null;
}

export interface ChartRangePresetsOwnProps<T extends object = object>
  extends ChartBrushRowsProps<T> {
  /** The choices, in order. */
  options: readonly ChartRangeOption[];
  /** The name of the choices together. Default "Range shown". */
  label?: string | undefined;
  /** Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default false. */
  disabled?: boolean | undefined;
}
export type ChartRangePresetsProps<T extends object = object> = ChartRangePresetsOwnProps<T> &
  Omit<PartProps<"div">, "children" | "defaultValue" | "onChange">;

type Common = Omit<ChartBrushOwnProps, "data" | "index" | "series"> &
  Omit<PartProps<"div">, "children" | "defaultValue">;

const Window = forwardRef<HTMLElement, Common & { rows: Rows }>(function Window(
  {
    rows,
    preview = "line",
    label,
    fromLabel = "Start",
    toLabel = "End",
    onRangeCommitted,
    size = "md",
    disabled = false,
    /* eslint-disable @typescript-eslint/no-unused-vars -- taken off what goes to the element */
    labels: _labels,
    locale: _locale,
    indexScale: _kind,
    range: _range,
    defaultRange: _default,
    onRangeChange: _change,
    timeZone: _zone,
    minSpan: _span,
    /* eslint-enable @typescript-eslint/no-unused-vars */
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { places, state, name } = rows;
  const last = places.length - 1;
  const [lo, hi] = [places[0] ?? 0, places[last] ?? 0];
  // Bars have room beside the first and the last.
  const pad =
    preview === "bar" && last > 0
      ? places.reduce(
          (gap, at, i) => (i ? Math.min(gap, at - (places[i - 1] as number)) : gap),
          hi - lo,
        ) / 2
      : 0;
  const domain = [lo - pad, hi + pad] as const;
  const percent = (at: number) =>
    round(Math.min(100, Math.max(0, ((at - domain[0]) / (domain[1] - domain[0] || 1)) * 100)));
  const held = heldPlaces(places, state.range);
  const [from, to] = state.range
    ? [percent(state.range[0] - pad), percent(state.range[1] + pad)]
    : [0, 100];
  const middle = round((from + to) / 2);
  const track = useRef<HTMLDivElement>(null);
  const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)] as const;

  const { moveEnd, commit, handlers } = useBrushDrag({
    rows,
    domain,
    held,
    disabled,
    onRangeCommitted,
    track,
    inputs,
  });

  // The ends stand inside the window, and outside one that has no room for them and for 24 px between, by which it is
  // moved.
  const lefts = [
    `max(0px, min(${from}%, ${middle}% - 2.25rem, 100% - 4.5rem))`,
    `min(100% - 1.5rem, max(${to}% - 1.5rem, ${middle}% + 0.75rem, 3rem))`,
  ];
  // Without rows they stay, for whoever has the focus on one while other rows are on their way.
  const isOff = disabled || last < 1;
  const handle = (which: 0 | 1) => {
    const at = which === 0 ? held[0] : held[1];
    return (
      <span
        data-slot="chart-brush-handle"
        data-end={which}
        className={cn(
          "absolute inset-y-0 flex w-6 items-center justify-center rounded-sm has-[input:focus-visible]:outline-hidden has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring",
          isOff ? "cursor-default" : "cursor-ew-resize",
          last < 1 && "opacity-0",
        )}
        style={{ left: lefts[which] }}
      >
        <span
          data-slot="chart-brush-grip"
          aria-hidden="true"
          className={cn(
            "h-2/3 w-2 rounded-full border-2 bg-card forced-colors:border-[CanvasText]",
            disabled ? "border-muted-foreground" : "border-primary",
          )}
        />
        <input
          ref={inputs[which]}
          type="range"
          data-slot="chart-brush-input"
          className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
          min={0}
          max={Math.max(0, last)}
          value={at}
          aria-label={which === 0 ? fromLabel : toLabel}
          aria-valuetext={name(at)}
          suppressHydrationWarning
          // Not `disabled`: what has the focus keeps it.
          aria-disabled={isOff || undefined}
          tabIndex={last < 1 ? -1 : undefined}
          onChange={(event) => {
            if (isOff) return;
            const before = state.range;
            flushSync(() => moveEnd(which, Number(event.target.value)));
            commit(before);
          }}
          onKeyDown={(event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return;
            const next = brushKey(event.key, at, Math.max(0, last));
            if (next === null) return;
            event.preventDefault();
            if (isOff || next === at) return;
            const before = state.range;
            flushSync(() => moveEnd(which, next));
            commit(before);
          }}
        />
      </span>
    );
  };

  return usePart(
    "div",
    "chart-brush",
    cn("mt-2 min-w-0 select-none text-foreground text-sm print:hidden", className),
    {
      ...props,
      children: (
        <div
          ref={track}
          data-slot="chart-brush-track"
          // A drawer around doesn't follow the finger.
          data-base-ui-swipe-ignore=""
          dir="ltr"
          className={cn(
            "relative touch-pan-y touch-pinch-zoom border-border border-b",
            size === "sm" ? "h-8" : "h-12",
            isOff ? "cursor-default" : "cursor-crosshair",
          )}
          {...handlers}
        >
          <ChartBrushPreview lines={rows.lines} places={places} domain={domain} preview={preview} />
          {last > 0 ? (
            <span
              data-slot="chart-brush-window"
              className={cn(
                "absolute inset-y-0 rounded-sm border-2 bg-primary/10 forced-colors:border-[Highlight]",
                disabled ? "border-muted-foreground" : "border-primary",
              )}
              style={{ left: `${from}%`, width: `${round(to - from)}%` }}
            />
          ) : null}
          {state.range ? (
            <span
              data-slot="chart-brush-body"
              className={cn("absolute inset-y-0", !disabled && "cursor-grab")}
              style={{ left: `calc(${lefts[0]} + 1.5rem)`, right: `calc(100% - ${lefts[1]})` }}
            />
          ) : null}
          {handle(0)}
          {handle(1)}
        </div>
      ),
    },
    ref,
    { role: "group", "aria-label": label, "data-disabled": disabled ? "" : undefined },
  );
});

const Own = forwardRef<HTMLElement, ChartBrushProps>(function ChartBrushOwn(
  { data, index, series, label = "Range", ...props },
  ref,
) {
  const rows = useOwnRows({
    ...props,
    data,
    index,
    series,
    showing: props.labels?.showing,
  });
  return (
    <>
      <Window {...props} rows={rows} label={label} ref={ref} />
      <p data-slot="chart-brush-status" role="status" className="sr-only">
        {rows.state.announcement}
      </p>
    </>
  );
});

const Brush = forwardRef<HTMLElement, ChartBrushProps>(function ChartBrush(
  { data, index, series, label, ...props },
  ref,
) {
  const frame = useContext(ChartContext);
  // The chart around says the stretch itself.
  return frame ? (
    <Window
      {...props}
      rows={rowsOfChart(frame)}
      label={label ?? `Range of ${frame.label}`}
      ref={ref}
    />
  ) : (
    <Own {...props} data={data} index={index} series={series} label={label} ref={ref} />
  );
});
/**
 * A small overview whose window picks the stretch that a chart shows. Inside a chart it needs nothing; by itself it
 * takes the rows and hands the stretch to whatever shows it.
 */
export const ChartBrush = Brush as unknown as <T extends object = object>(
  props: ChartBrushProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;

type PresetsProps = ChartRangePresetsProps & { rows: Rows };

const Choices = forwardRef<HTMLElement, PresetsProps>(function Choices(
  {
    rows,
    options,
    label = "Range shown",
    size = "md",
    disabled = false,
    /* eslint-disable @typescript-eslint/no-unused-vars -- taken off what goes to the element */
    locale: _locale,
    indexScale: _kind,
    range: _range,
    defaultRange: _default,
    onRangeChange: _change,
    timeZone: _zone,
    /* eslint-enable @typescript-eslint/no-unused-vars */
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { places, state, least, time, timeZone } = rows;
  const [pressed, setPressed] = useState<number | null>(null);
  const held = heldPlaces(places, state.range);
  // How many steps of the places the shortest stretch is.
  let steps = 0;
  while (
    steps < places.length - 1 &&
    (places[places.length - 1] as number) - (places[places.length - 1 - steps] as number) < least
  )
    steps++;
  const stretches = options.map((option) =>
    presetPlaces(places, option.value, { time, timeZone, least: steps }),
  );
  const fits = stretches.flatMap(([a, b], i) => (a === held[0] && b === held[1] ? [i] : []));
  // Of two that show the same, the one that was pressed, or else "All".
  const chosen =
    places.length === 0
      ? undefined
      : pressed !== null && fits.includes(pressed)
        ? pressed
        : (fits.find((i) => options[i]?.value === null) ?? fits[0]);
  return usePart(
    "div",
    "chart-range-presets",
    cn("min-w-0 text-sm print:hidden", className),
    {
      ...props,
      children: (
        <SegmentedControl<number | null>
          aria-label={label}
          size={size}
          disabled={disabled}
          value={chosen ?? null}
          onValueChange={(next) => {
            const found = stretches[next as number];
            if (!found) return;
            setPressed(next);
            const [a, b] = found;
            state.set([
              a === 0 ? -Infinity : (places[a] as number),
              b === places.length - 1 ? Infinity : (places[b] as number),
            ]);
          }}
          className="max-w-full flex-wrap"
        >
          {options.map((option, i) => (
            <SegmentedControlItem
              key={`${option.label} ${option.value}`}
              value={i}
              data-slot="chart-range-preset"
            >
              <bdi data-slot="chart-range-preset-text">{option.label}</bdi>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ),
    },
    ref,
  );
});

const OwnPresets = forwardRef<HTMLElement, ChartRangePresetsProps>(function ChartRangePresetsOwn(
  { data, index, ...props },
  ref,
) {
  const rows = useOwnRows({ ...props, data, index });
  return (
    <>
      <Choices {...props} rows={rows} ref={ref} />
      <p data-slot="chart-range-presets-status" role="status" className="sr-only">
        {rows.state.announcement}
      </p>
    </>
  );
});

const Presets = forwardRef<HTMLElement, ChartRangePresetsProps>(function ChartRangePresets(
  { data, index, ...props },
  ref,
) {
  const frame = useContext(ChartContext);
  return frame ? (
    <Choices {...props} rows={rowsOfChart(frame)} ref={ref} />
  ) : (
    <OwnPresets {...props} data={data} index={index} ref={ref} />
  );
});
/** A row of stretches to choose from, such as "7 days" and "All", counted back from the latest row. */
export const ChartRangePresets = Presets as unknown as <T extends object = object>(
  props: ChartRangePresetsProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
