"use client";

import { cn } from "cn";
import { LockIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useChartActive, useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import {
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import { parseDecimal } from "../../lib/decimal-text.js";
import {
  changedValues,
  type RowRules,
  type RowValues,
  sumOf,
} from "../../lib/editable-chart-values.js";
import { fieldClasses } from "../../lib/field-styles.js";
import { ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

/** What a change comes with. */
export interface EditableChartDetails {
  /** The place in `data` of the row that was changed. With `keepTotal` others change with it. */
  row: number;
}

export interface EditableChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "value"
    | "defaultValue"
    | "onValueChange"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "legend"
    | "guide"
  > {
  /** One row for each value. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The field with the values to begin with. One that is missing starts empty. */
  valueKey: NumericKey<T>;
  /** One number for each row, in the order of `data`, when you hold them. null where there is none yet. */
  value?: readonly (number | null)[] | undefined;
  /** Default the field `valueKey` of `data`. */
  defaultValue?: readonly (number | null)[] | undefined;
  /** Called with all values at each change, also while one is dragged. */
  onValueChange?:
    | ((value: readonly (number | null)[], details: EditableChartDetails) => void)
    | undefined;
  /** Called when a value is let go of, and after each key: the moment to save. */
  onValueCommitted?:
    | ((value: readonly (number | null)[], details: EditableChartDetails) => void)
    | undefined;
  /** A line with handles, or bars with a grip at their ends. Default "line". */
  variant?: "line" | "bar" | undefined;
  /** What an arrow key adds, and where a dragged value lands. Default 1. */
  step?: number | undefined;
  /** Default 0. */
  min?: number | undefined;
  /** Without one a drag goes up to the end of the axis, which grows after it, and the keys go on. */
  max?: number | undefined;
  /** The rows that keep their value, by their text in the index field. */
  locked?: readonly string[] | undefined;
  /** Whether the other rows that aren't locked give way in proportion, so that the sum stays. Default false. */
  keepTotal?: boolean | undefined;
  /** The field with the values to compare with, such as last year's, and their name. They are drawn in grey. */
  compare?: { key: NumericKey<T>; label: string } | undefined;
  /** The name of the values in the legend and the tooltip. Default "Value". */
  valueLabel?: string | undefined;
  /** Any CSS colour. Default the first chart colour. */
  color?: string | undefined;
  /** Default "linear". */
  curve?: "linear" | "smooth" | "step" | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** Default true with `compare`. */
  legend?: boolean | undefined;
  /** The name in a form's data, which gets one entry for each row, in their order. */
  name?: string | undefined;
  /** The id of a form that isn't around the chart. */
  form?: string | undefined;
  disabled?: boolean | undefined;
  /** The values can be reached, read and sent, but not changed. */
  readOnly?: boolean | undefined;
  /** What a screen reader says after the value of a locked row. Default "locked". */
  lockedLabel?: string | undefined;
  /** Stands below the chart with `keepTotal`. Default "Total stays 1,200". */
  totalText?: ((total: string) => string) | undefined;
}

export type EditableChartProps<T extends object = object> = EditableChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<EditableChartOwnProps<object>, "index" | "valueKey" | "idKey" | "compare"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    idKey?: never | undefined;
    compare?: { key: string; label: string } | undefined;
  };

const slot = "editable-chart";
/** How long a finger rests on a column before it takes the handle, in milliseconds. Sooner it scrolls the page. */
const HOLD = 350;
/** How far a finger may shake meanwhile, and how far one moves a handle before that is a drag, in pixels. */
const SHAKE = 8;
const SLIP = 3;
/** A press so near to a handle takes it where it is. Elsewhere in the column the value comes to the pointer. */
const NEAR = 16;
/** Nearer to the upper edge than this, in percent, the value stands below its handle. */
const topRoom = { sm: 34, md: 20, lg: 12 } as const;

interface Drag {
  row: number;
  /** All values before it, which each step starts from: on the way back everything is as it was. */
  from: RowValues;
  /** The ends of the value axis, which stands still meanwhile. */
  domain: readonly [number, number];
}

interface HandlesProps {
  variant: "line" | "bar";
  list: RowValues;
  names: readonly string[];
  rules: RowRules;
  disabled: boolean;
  readOnly: boolean;
  color: string;
  form: string | undefined;
  percent: boolean;
  lockedLabel: string;
  totalId: string | undefined;
  reversed: boolean;
  drag: Drag | null;
  onDrag: (drag: Drag | null) => void;
  /** The row whose number is being typed. */
  typing: number | null;
  onTyping: (row: number | null) => void;
  onChange: (list: RowValues, row: number) => void;
  onCommit: (list: RowValues, row: number) => void;
}

/** A slider for each value, and what a pointer does to them. */
function Handles({
  variant,
  list,
  names,
  rules,
  disabled,
  readOnly,
  color,
  form,
  percent,
  lockedLabel,
  totalId,
  reversed,
  drag,
  onDrag,
  typing,
  onTyping,
  onChange,
  onCommit,
}: HandlesProps) {
  const frame = useChartFrame("EditableChart");
  const { row: pointed } = useChartActive("EditableChart");
  const { visible, x, size, locale, noValueLabel } = frame;
  const { step, min, max } = rules;
  const editable = !disabled && !readOnly;
  const area = useRef<HTMLDivElement>(null);
  /** What the current drag knows besides `drag`, which only comes with the next render. */
  const grip = useRef<{
    drag: Drag;
    list: RowValues;
    offset: number;
    near: boolean;
    at: number;
    moved: boolean;
  } | null>(null);
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  /** The values before a run of keys on one row, so that ten small steps share as one large one does. */
  const run = useRef<{ row: number; from: RowValues; last: RowValues } | null>(null);

  const placeOf = (value: number | null) => frame.y(value ?? frame.base());
  const { values: places } = useChartMotion([visible.map((row) => placeOf(list[row] ?? null))], {
    ref: frame.plotRef,
    series: ["handles"],
    keys: visible.map((row) => frame.ids[row] as string),
    animate: drag ? "none" : frame.animate,
  });

  const inputOf = (row: number) =>
    area.current?.querySelector<HTMLInputElement>(`input[data-row="${row}"]`);
  const release = useCallback(() => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  }, []);
  useEffect(() => release, [release]);
  // A finger that has taken a handle must not scroll the page. Only a listener that isn't passive can say so.
  useEffect(() => {
    const box = area.current;
    const stay = (event: TouchEvent) => {
      if (grip.current && event.cancelable) event.preventDefault();
    };
    box?.addEventListener("touchmove", stay, { passive: false });
    return () => box?.removeEventListener("touchmove", stay);
  }, []);

  const follow = usePointerDrag({
    axis: "y",
    disabled: !editable,
    onStart: ({ x: across, y, event }) => {
      const row = frame.indexScale.nearest(across * 100);
      if (row === null) return;
      const height = area.current?.getBoundingClientRect().height ?? 0;
      const offset = placeOf(list[row] ?? null) - y * 100;
      const near = Math.abs(offset / 100) * height <= NEAR;
      const next: Drag = { row, from: list, domain: frame.valueScales.start.domain };
      grip.current = {
        drag: next,
        list,
        // A finger covers what it holds, so the value moves with it and doesn't jump under it.
        offset: near || event.pointerType === "touch" ? offset : 0,
        near,
        at: event.clientY,
        moved: !near && event.pointerType !== "touch",
      };
      run.current = null;
      onTyping(null);
      onDrag(next);
      inputOf(row)?.focus({ preventScroll: true });
    },
    onMove: ({ y, event }) => {
      const now = grip.current;
      if (!now) return;
      if (Math.abs(event.clientY - now.at) > SLIP) now.moved = true;
      if (!now.moved) return;
      const place = Math.min(100, Math.max(0, y * 100 + now.offset));
      const [low, high] = now.drag.domain;
      const part = (reversed ? place : 100 - place) / 100;
      const next = changedValues(now.drag.from, now.drag.row, low + (high - low) * part, rules);
      if (next.every((value, i) => value === now.list[i])) return;
      now.list = next;
      onChange(next, now.drag.row);
    },
    onEnd: ({ canceled }) => {
      const now = grip.current;
      grip.current = null;
      onDrag(null);
      if (!now) return;
      const { row, from } = now.drag;
      const changed = now.list !== from;
      if (canceled) {
        if (changed) onChange(from, row);
      } else if (changed) onCommit(now.list, row);
      // A press that moved nothing is one on the handle: for those who can't drag.
      else if (now.near && !now.moved) onTyping(row);
    },
  });

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    release();
    const { currentTarget, target, nativeEvent, button, ctrlKey, clientX, clientY } = event;
    if (!editable || (target as Element).closest(`[data-slot="${slot}-field"]`)) return;
    const box = currentTarget.getBoundingClientRect();
    const row = frame.indexScale.nearest(((clientX - box.left) / box.width) * 100);
    // Also one that a fieldset disables.
    if (row === null || rules.isLocked(row) || inputOf(row)?.matches(":disabled")) return;
    const onHandle = (target as Element).closest(`[data-slot="${slot}-grab"]`);
    if (event.pointerType !== "touch" || onHandle) {
      follow.onPointerDown?.(event);
      return;
    }
    const press = { currentTarget, nativeEvent, button, ctrlKey } as PointerEvent<HTMLDivElement>;
    const timer = setTimeout(() => {
      hold.current = null;
      follow.onPointerDown?.(press);
    }, HOLD);
    hold.current = { timer, x: clientX, y: clientY };
  };

  const set = (row: number, wanted: number, exact = false) => {
    const known = run.current;
    const goesOn =
      !exact && known?.row === row && known.last.every((value, i) => value === (list[i] ?? null));
    const from = goesOn ? known.from : list;
    const next = changedValues(from, row, wanted, rules, exact);
    if (next.length === list.length && next.every((value, i) => value === list[i])) return;
    run.current = { row, from, last: next };
    onChange(next, row);
    onCommit(next, row);
  };
  const onKeyDown = (event: KeyboardEvent, row: number, high: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const now = list[row] ?? Math.max(min, 0);
    const to = {
      ArrowUp: now + step,
      ArrowRight: now + step,
      ArrowDown: now - step,
      ArrowLeft: now - step,
      PageUp: now + 10 * step,
      PageDown: now - 10 * step,
      Home: min,
      End: high,
    }[event.key];
    const opens = event.key === "Enter";
    if (to === undefined && !opens) return;
    if (opens && (!editable || rules.isLocked(row))) return;
    // Enter would send a form around the chart, and an arrow scroll the page.
    event.preventDefault();
    if (!editable || rules.isLocked(row) || drag) return;
    if (opens) onTyping(row);
    else set(row, to as number);
  };

  const { style } = follow;
  return (
    <div
      ref={area}
      data-slot={`${slot}-handles`}
      // Plots don't mirror.
      dir="ltr"
      className={cn(
        "absolute inset-0",
        editable && "pointer-events-auto cursor-ns-resize",
        disabled && "opacity-50",
      )}
      {...(editable
        ? {
            style: { ...style, touchAction: undefined },
            onPointerDown,
            onMouseDown: follow.onMouseDown,
            onPointerMove: (event: PointerEvent) => {
              const at = hold.current;
              if (at && Math.hypot(event.clientX - at.x, event.clientY - at.y) > SHAKE) release();
            },
            onPointerUp: release,
            onPointerCancel: release,
          }
        : {})}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset has a box and a legend of its own */}
      <div
        role="group"
        data-slot={`${slot}-group`}
        aria-label={frame.label}
        aria-describedby={totalId}
        className="absolute inset-0"
        style={colorOf(color)}
      >
        {visible.map((row, i) => {
          const at = x(row);
          if (!(at >= -1e-6 && at <= 100 + 1e-6)) return null;
          const value = list[row] ?? null;
          const top = places[0]?.[i] ?? placeOf(value);
          const locked = rules.isLocked(row);
          const dragged = drag?.row === row;
          const written = value === null ? noValueLabel : frame.formatValue(value, 0);
          const high = Math.max(max ?? frame.valueScales.start.domain[1], value ?? min);
          const spot = { left: `${round(at)}%`, top: `${round(top)}%` };
          const below = top < topRoom[size];
          const beside = {
            left: `${round(at)}%`,
            top: `${round(Math.min(100, Math.max(0, top)))}%`,
            translate: `${centredInside(at)} ${below ? "0.875rem" : "calc(-100% - 0.875rem)"}`,
          };
          const old = dragged ? (drag.from[row] ?? null) : null;
          return (
            <div key={frame.ids[row]} data-slot={`${slot}-row`} className="contents">
              {old !== null && old !== value ? (
                <span
                  data-slot={`${slot}-old`}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute w-8 -translate-x-1/2 border-t-2 border-dotted forced-colors:border-[CanvasText]",
                    // Inside of the bar, or beyond its end.
                    variant === "bar" && Math.abs(value ?? 0) > Math.abs(old)
                      ? "border-card forced-colors:border-[Canvas]"
                      : "border-foreground/60",
                  )}
                  style={{ ...spot, top: `${round(placeOf(old))}%` }}
                />
              ) : null}
              <input
                type="range"
                data-slot={`${slot}-slider`}
                data-row={row}
                aria-label={names[row]}
                aria-orientation="vertical"
                aria-valuetext={locked ? `${written}, ${lockedLabel}` : written}
                aria-readonly={readOnly || locked || undefined}
                min={Math.min(min, value ?? min)}
                max={high}
                step={step}
                value={value ?? Math.max(min, 0)}
                disabled={disabled}
                form={form}
                // What a screen reader on a touch screen does. The keys are answered below.
                onChange={(event) => {
                  if (editable) set(row, Number(event.target.value));
                }}
                onKeyDown={(event) => onKeyDown(event, row, high)}
                onBlur={() => {
                  run.current = null;
                }}
                className="peer pointer-events-none absolute m-0 size-6 -translate-x-1/2 -translate-y-1/2 opacity-0"
                style={spot}
                suppressHydrationWarning
              />
              <span
                data-slot={`${slot}-grab`}
                aria-hidden="true"
                className={cn(
                  "group/grab absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full peer-focus-visible:bg-card peer-focus-visible:ring-(length:--glowyx-ring-width,3px) peer-focus-visible:ring-ring peer-focus-visible:outline-hidden",
                  editable &&
                    (locked
                      ? "pointer-events-auto cursor-(--glowyx-cursor-disabled,not-allowed)"
                      : "pointer-events-auto touch-none pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']"),
                )}
                style={spot}
              >
                <span
                  data-slot={`${slot}-handle`}
                  data-locked={locked ? "" : undefined}
                  data-readonly={readOnly ? "" : undefined}
                  data-disabled={disabled ? "" : undefined}
                  data-empty={value === null ? "" : undefined}
                  data-dragging={dragged ? "" : undefined}
                  className={cn(
                    "flex items-center justify-center bg-card transition-[scale] duration-150 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:border-[CanvasText]",
                    locked
                      ? "size-4 rounded-xs border border-muted-foreground text-muted-foreground"
                      : readOnly
                        ? "size-2 rounded-full bg-(--chart-color) forced-colors:bg-[CanvasText]"
                        : "border-2 border-(--chart-color) shadow-[0_0_10px_color-mix(in_oklab,var(--chart-color)_calc(70%_*_var(--glow-dark,0)),transparent)]",
                    !locked &&
                      !readOnly &&
                      (variant === "bar"
                        ? "h-2.5 w-6 rounded-full"
                        : "size-(--glowyx-editable-chart-handle-size,--spacing(3)) rounded-full"),
                    value === null && "border-dashed",
                    editable && !locked && (dragged || pointed === row) && "scale-140",
                  )}
                >
                  {locked ? (
                    <LockIcon data-slot={`${slot}-lock`} className="size-2.5" strokeWidth={2.5} />
                  ) : null}
                </span>
              </span>
              <span
                data-slot={`${slot}-pill`}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute z-1 max-w-full truncate whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 font-medium text-background tabular-nums [print-color-adjust:exact] print:hidden forced-colors:border",
                  dragged && typing === null ? "opacity-100" : "opacity-0",
                  typing === null && "peer-focus-visible:opacity-100",
                )}
                style={beside}
              >
                <bdi suppressHydrationWarning>{written}</bdi>
              </span>
              {typing === row ? (
                <Typed
                  name={names[row] ?? ""}
                  value={value}
                  locale={locale}
                  percent={percent}
                  style={beside}
                  onDone={(next, back) => {
                    onTyping(null);
                    if (next !== null) set(row, next, true);
                    if (back) inputOf(row)?.focus({ preventScroll: true });
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A small field at a handle, for an exact number. */
function Typed({
  name,
  value,
  locale,
  percent,
  style,
  onDone,
}: {
  name: string;
  value: number | null;
  locale: Intl.LocalesArgument;
  percent: boolean;
  style: React.CSSProperties;
  /** With null nothing was typed. `back` is whether the focus belongs to the handle again. */
  onDone: (value: number | null, back: boolean) => void;
}) {
  const [text, setText] = useState(() =>
    value === null
      ? ""
      : new Intl.NumberFormat(locale, { maximumFractionDigits: 12, useGrouping: false }).format(
          percent ? Number((value * 100).toFixed(12)) : value,
        ),
  );
  const [wrong, setWrong] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, []);
  const finish = (next: number | null, back: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(next, back);
  };
  const latest = useRef(finish);
  useEffect(() => {
    latest.current = finish;
  });
  // On the window: with the pointer over the plot the frame's cursor takes the first Escape there, to hide its tooltip,
  // and it wouldn't get as far as the field. One listener for good: that hiding renders before the next listener's turn,
  // and a new one would come too late.
  useEffect(() => {
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      // It ends the typing, not the dialog around it.
      event.stopPropagation();
      event.preventDefault();
      latest.current(null, true);
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, []);
  const read = () => {
    const own = parseDecimal(percent ? text.replace("%", "") : text, locale);
    if (own === null) return null;
    return percent ? Number((Number(own) / 100).toFixed(14)) : Number(own);
  };
  return (
    <input
      ref={field}
      data-slot={`${slot}-field`}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      enterKeyHint="done"
      aria-label={name}
      aria-invalid={wrong || undefined}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        setWrong(false);
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key !== "Enter") return;
        event.preventDefault();
        const next = read();
        if (next === null && text.trim() !== "") setWrong(true);
        else finish(next, true);
      }}
      onBlur={() => finish(read(), false)}
      className={cn(
        fieldClasses.box,
        fieldClasses.height.sm,
        fieldClasses.padding.sm,
        fieldClasses.text.sm,
        fieldClasses.states,
        "pointer-events-auto absolute z-2 w-24 cursor-text select-text text-center tabular-nums",
      )}
      style={style}
    />
  );
}

/** The values to compare with: a mark across each bar, which it can't hide behind. */
function OldBars({ values }: { values: RowValues }) {
  const { visible, y, extent } = useChartFrame("EditableChart");
  return visible.map((row) => {
    const value = values[row] ?? null;
    const { from, to } = extent(row);
    if (value === null || Number.isNaN(from)) return null;
    return (
      <span
        key={row}
        data-slot={`${slot}-compare`}
        aria-hidden="true"
        className="absolute h-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground ring-1 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
        style={{
          left: `${round((from + to) / 2)}%`,
          top: `${round(y(value))}%`,
          width: `min(${round((to - from) * 0.95)}%, 3.75rem)`,
        }}
      />
    );
  });
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function EditableChart(
  {
    data,
    index,
    valueKey,
    value,
    defaultValue,
    onValueChange,
    onValueCommitted,
    variant = "line",
    step: givenStep = 1,
    min = 0,
    max,
    locked = [],
    keepTotal = false,
    compare,
    valueLabel = "Value",
    color: givenColor,
    curve = "linear",
    legend = compare !== undefined,
    name,
    form,
    disabled = false,
    readOnly = false,
    lockedLabel = "locked",
    totalText = (total) => `Total stays ${total}`,
    tooltip = true,
    animate = "change",
    format,
    axisFormat,
    locale: givenLocale,
    className,
    children,
    ...props
  },
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const totalId = useId();
  const locale = useFormatLocale(givenLocale);
  const { key, ref } = useFormReset(forwardedRef);
  const [held, setHeld] = useResetValue<RowValues | null>(key, value, defaultValue ?? null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [typing, setTyping] = useState<number | null>(null);
  const step = givenStep > 0 ? givenStep : 1;

  const own = data.map((row) => readValue(row, valueKey));
  // Rows that came after the values were taken begin with their own.
  const list = data.map((_, row) => {
    const now = held && row < held.length ? held[row] : own[row];
    return typeof now === "number" && Number.isFinite(now) ? now : null;
  });
  const others = compare ? data.map((row) => readValue(row, compare.key)) : null;
  const names = data.map((row) => labelOf(row, index));
  const rules: RowRules = {
    step,
    min,
    max,
    keepTotal,
    isLocked: (row) => locked.includes(names[row] ?? ""),
  };

  const all = [...list, ...(others ?? [])].flatMap((number) => number ?? []);
  // Bars stand on zero. The axis of a line begins at `min`, or a step from 1,010 to 1,011 couldn't be dragged.
  const [low, high] = [Math.min(...all, variant === "bar" ? 0 : min), Math.max(...all, 0)];
  const editable = !disabled && !readOnly;
  if (typing !== null && !(editable && typing < data.length && !rules.isLocked(typing))) {
    setTyping(null);
  }
  // The axis ends where the values do. Without an end there is room to drag the largest one up.
  const top = max !== undefined && high <= max ? max : undefined;
  const reach =
    max === undefined && editable ? [high > 0 ? high * 1.15 : Math.max(min, 0) + 10 * step] : [];
  const { color } = seriesStyle(0, givenColor);
  const numbers = exactFormat(list, locale, format);
  const signed = valueFormat(locale, {
    ...format,
    maximumFractionDigits: numbers.resolvedOptions().maximumFractionDigits,
    minimumFractionDigits: undefined,
    signDisplay: "exceptZero",
  });
  const noValue = props.noValueLabel ?? "No data";

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={index as never}
      series={
        [
          { key: valueKey, label: valueLabel, color },
          ...(compare
            ? [
                {
                  key: compare.key,
                  label: compare.label,
                  color: "var(--muted-foreground)",
                  // As a line it keeps its full strength: a muted one is too faint to read a plan against.
                  muted: variant === "bar",
                },
              ]
            : []),
        ] as never
      }
      // Where nothing has a value yet, the frame would say that there is no data. The last list has no series.
      values={[list, ...(others ? [others] : []), ...(all.length === 0 ? [[0]] : [])]}
      // A line too starts half a row in: a handle at the very edge would stand on the numbers of the axis.
      mode="band"
      swatch={variant}
      min={drag ? drag.domain[0] : low < min ? undefined : min || undefined}
      max={drag ? drag.domain[1] : top}
      reach={reach}
      animate={drag ? "none" : animate}
      activeDots={false}
      guide="none"
      legend={legend}
      tooltip={drag === null && typing === null && tooltip}
      details={(row) => {
        const [now, before] = [list[row] ?? null, others?.[row] ?? null];
        const line = {
          key: valueKey,
          label: valueLabel,
          value: now,
          text: now === null ? noValue : numbers.format(now),
          note: now === null || before === null ? undefined : signed.format(now - before),
          series: 0,
        };
        if (!compare) return [line];
        const text = before === null ? noValue : numbers.format(before);
        return [line, { key: compare.key, label: compare.label, value: before, text, series: 1 }];
      }}
      format={format}
      // Compact, as the frame writes them, 1,000, 1,010 and 1,020 would all be 1K on an axis that begins there.
      axisFormat={
        axisFormat ??
        (variant === "line" && min >= 1000 && format?.style !== "percent"
          ? { ...format }
          : undefined)
      }
      locale={givenLocale}
      className={cn(
        // Each handle is a slider that says its row, so the frame's own would say everything twice.
        "[&_[data-slot=editable-chart-cursor]]:[display:none]",
        className,
      )}
    >
      <ChartPlot>
        <div
          data-slot={`${slot}-values`}
          className={cn("absolute inset-0", disabled && "opacity-50")}
        >
          {variant === "bar" ? (
            <>
              <ChartBars keys={[valueKey]} layout="overlaid" />
              {others ? <OldBars values={others} /> : null}
            </>
          ) : (
            <ChartLines keys={[...(compare ? [compare.key] : []), valueKey]} curve={curve} />
          )}
        </div>
        <Handles
          variant={variant}
          list={list}
          names={names}
          rules={rules}
          disabled={disabled}
          readOnly={readOnly}
          color={color}
          form={form}
          percent={format?.style === "percent"}
          lockedLabel={lockedLabel}
          totalId={keepTotal ? totalId : undefined}
          reversed={props.valueAxis?.reverse === true}
          drag={drag}
          onDrag={setDrag}
          typing={typing}
          onTyping={setTyping}
          onChange={(next, row) => {
            setHeld(next);
            onValueChange?.(next, { row });
          }}
          onCommit={(next, row) => onValueCommitted?.(next, { row })}
        />
      </ChartPlot>
      {keepTotal ? (
        <p
          id={totalId}
          data-slot={`${slot}-total`}
          className="mt-1 text-muted-foreground"
          suppressHydrationWarning
        >
          {totalText(exactFormat([sumOf(list)], locale, format).format(sumOf(list)))}
        </p>
      ) : null}
      {name === undefined
        ? null
        : list.map((number, row) => (
            <input
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its place, and names may repeat
              key={row}
              type="hidden"
              name={name}
              value={number ?? ""}
              disabled={disabled}
              form={form}
            />
          ))}
      {children}
    </ChartFrame>
  );
});

/** A line or bars whose values people set: by dragging, with the keys, or by typing a number. */
export const EditableChart = Chart as unknown as <T extends object>(
  props: EditableChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
