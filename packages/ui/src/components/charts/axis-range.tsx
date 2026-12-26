"use client";

import { cn } from "cn";
import { type ChangeEvent, type CSSProperties, type KeyboardEvent, useRef } from "react";
import { type PointerDragPoint, usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { clamp, movedBar, nextStep, niceStep, stopAt, tidy } from "../../lib/axis-range-math.js";
import { round } from "../../lib/chart-utils.js";

/** From the lowest to the highest value that shows. */
export type AxisRangeValue = readonly [low: number, high: number];

export interface AxisRangeProps {
  /** Its data-slot, and the start of its parts'. Default "axis-range". */
  slot?: string | undefined;
  /** What the axis measures. It names the grips: "Price, at least". */
  label: string;
  /** The ends of the axis. For categories 0 and the number of the last one, with a step of 1. */
  min: number;
  max: number;
  /** What an arrow key moves a grip by. Default about a hundredth of the axis. */
  step?: number | undefined;
  /** The range, in the units of the axis. Null is all of it. What lies outside the axis is cut off. */
  value: AxisRangeValue | null;
  /** Called at each change, also during a drag. A range that covers the whole axis is null. */
  onValueChange: (value: AxisRangeValue | null) => void;
  /** Default "vertical", with the highest value at the top. */
  orientation?: "vertical" | "horizontal" | undefined;
  /** Whether the axis runs the other way. */
  reversed?: boolean | undefined;
  /** Writes a value beside its grip and says it. For categories this is the name. */
  formatValue: (value: number) => string;
  /** Default "at least". */
  lowLabel?: string | undefined;
  /** Default "at most". */
  highLabel?: string | undefined;
  /** Where the values stand: right of the axis or below it, or with "start" left or above. Default "end". */
  side?: "start" | "end" | undefined;
  /** Puts it on the line of the axis. It is as long as its place, and 1.5rem across. */
  className?: string | undefined;
}

/** How far a pointer goes before it drags. Up to there it is a click. */
const SLIP = 3;

const LOW = 0;
const HIGH = 1;
type Grip = typeof LOW | typeof HIGH;

interface Drag {
  from: PointerDragPoint;
  /** What Escape brings back. */
  before: AxisRangeValue | null;
  low: number;
  high: number;
  /** Where the pointer went down, from 0 at the low end to 1. */
  share: number;
  /** The grips under it. */
  near: Grip[];
  onBar: boolean;
  /** What it moves, once it is a drag. */
  moves?: Grip | "bar" | "new" | undefined;
}

// It lies on the picture of an axis, which runs from left to right in every language.
/** Two grips on the line of an axis, and a bar between them that narrows what a chart shows. */
export function AxisRange({
  slot = "axis-range",
  label,
  min,
  max,
  step: givenStep,
  value,
  onValueChange,
  orientation = "vertical",
  reversed = false,
  formatValue,
  lowLabel = "at least",
  highLabel = "at most",
  side = "end",
  className,
}: AxisRangeProps) {
  const vertical = orientation === "vertical";
  /** Whether the lowest value is at the bottom or on the right. */
  const flipped = vertical !== reversed;
  const span = max - min;
  /** A single value can't be narrowed. */
  const empty = !(span > 0 && Number.isFinite(span));
  const step = givenStep && givenStep > 0 ? givenStep : empty ? 1 : niceStep(span / 100);

  const held = value && !empty && value.every(Number.isFinite) ? value : null;
  const low = held ? clamp(Math.min(...held), min, max) : min;
  const high = held ? clamp(Math.max(...held), min, max) : max;
  const ends = [low, high] as const;
  const narrowed = low > min || high < max;

  const rootRef = useRef<HTMLDivElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  /** The range as it was told last, which a render may not have brought back yet. */
  const told = useRef<AxisRangeValue | null>(null);

  const tell = (from: number, to: number) => {
    const next: AxisRangeValue | null = from <= min && to >= max ? null : [from, to];
    if (String(next) === String(told.current)) return;
    told.current = next;
    onValueChange(next);
  };
  const setGrip = (grip: Grip, wanted: number) => {
    told.current = narrowed ? ends : null;
    if (grip === LOW) tell(clamp(wanted, min, high), high);
    else tell(low, clamp(wanted, low, max));
  };

  const onKeyDown = (grip: Grip) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // Along the axis the keys go as it is drawn. Across it, right and up are more.
    const on = flipped ? -1 : 1;
    const count = {
      ArrowUp: vertical ? -on : 1,
      ArrowDown: vertical ? on : -1,
      ArrowRight: vertical ? 1 : on,
      ArrowLeft: vertical ? -1 : -on,
      PageUp: 10,
      PageDown: -10,
      Home: Number.NEGATIVE_INFINITY,
      End: Number.POSITIVE_INFINITY,
    }[event.key];
    if (count === undefined) return;
    event.preventDefault();
    setGrip(grip, Number.isFinite(count) ? nextStep(ends[grip], step, count) : count);
  };
  /** Speech and the gestures of a screen reader set the slider itself. */
  const onChange = (grip: Grip) => (event: ChangeEvent<HTMLInputElement>) => {
    const wanted = Number(event.target.value);
    const now = ends[grip];
    const near = tidy(Math.round(wanted / step) * step);
    const goes = wanted < now ? -1 : 1;
    // A move that is less than a step is meant as one.
    setGrip(grip, (near - now) * goes > 0 ? near : nextStep(now, step, goes));
  };

  const shareAt = (point: PointerDragPoint) => {
    const at = vertical ? point.y : point.x;
    return flipped ? 1 - at : at;
  };
  /** The pixels along the axis and across it. */
  const measure = () => {
    const { width = 0, height = 0 } = rootRef.current?.getBoundingClientRect() ?? {};
    return vertical ? [height || 1, width] : [width || 1, height];
  };
  /** The nearest value that a drag stops at. */
  const stop = (place: number) => stopAt(place, { min, max, step, length: measure()[0] as number });
  const focus = (grip: Grip) => inputs.current[grip]?.focus({ preventScroll: true });

  const press = usePointerDrag({
    axis: vertical ? "y" : "x",
    disabled: empty,
    onStart: (from) => {
      const share = shareAt(from);
      const [length, across] = measure() as [number, number];
      const far = ends.map((end) => Math.abs((end - min) / span - share) * length);
      const least = Math.min(...far);
      // A grip is as wide as the band, which grows with the reader's text.
      const near = ([LOW, HIGH] as const).filter(
        (grip) => least <= across / 2 && (far[grip] as number) - least < 1,
      );
      const place = min + share * span;
      const onBar = narrowed && place > low && place < high;
      drag.current = { from, before: narrowed ? held : null, low, high, share, near, onBar };
      told.current = narrowed ? ends : null;
      if (near.length > 0) focus(near[0] as Grip);
    },
    onMove: (point) => {
      const now = drag.current;
      if (!now) return;
      const share = shareAt(point);
      const by = (share - now.share) * span;
      if (now.moves === undefined) {
        const { clientX, clientY } = now.from.event;
        const [x, y] = [point.event.clientX - clientX, point.event.clientY - clientY];
        // At the end of the axis `by` stays 0, however far the pointer goes.
        if (Math.hypot(x, y) < SLIP || by === 0) return;
        // Where two grips have met, the way it goes says which one is meant.
        const grip = now.near.length > 1 ? (by < 0 ? LOW : HIGH) : now.near[0];
        now.moves = grip ?? (now.onBar ? "bar" : "new");
        focus(grip ?? (by < 0 ? LOW : HIGH));
      }
      if (now.moves === LOW) tell(Math.min(stop(now.low + by), now.high), now.high);
      else if (now.moves === HIGH) tell(now.low, Math.max(stop(now.high + by), now.low));
      else if (now.moves === "bar")
        tell(...movedBar(stop(now.low + by), now.high - now.low, min, max));
      else {
        const [a, b] = [stop(min + now.share * span), stop(min + share * span)];
        tell(Math.min(a, b), Math.max(a, b));
      }
    },
    onEnd: ({ canceled }) => {
      const now = drag.current;
      drag.current = null;
      if (!now) return;
      if (canceled) tell(...(now.before ?? ([min, max] as const)));
      // A press beside the bar takes the range away.
      else if (now.moves === undefined && now.near.length === 0 && !now.onBar) tell(min, max);
    },
  });

  /** How far along the picture each grip is, in percent. A single value lies at both ends of its axis. */
  const places = ends.map((end, grip) => {
    const share = empty ? grip : (end - min) / span;
    return round((flipped ? 1 - share : share) * 100);
  });
  const first = Math.min(...places);
  const last = Math.max(...places);
  const inOrder = flipped ? ([HIGH, LOW] as const) : ([LOW, HIGH] as const);

  // An axis without any values.
  if (!Number.isFinite(span)) return null;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form, and this is a part of a chart
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      data-slot={slot}
      data-orientation={orientation}
      data-narrowed={narrowed ? "" : undefined}
      data-base-ui-swipe-ignore={vertical ? "y" : "x"}
      {...press}
      className={cn(
        "group/range relative shrink-0 [direction:ltr]",
        vertical ? "h-full w-6" : "h-6 w-full",
        !empty && "cursor-crosshair",
        className,
      )}
    >
      {narrowed ? (
        <span
          data-slot={`${slot}-bar`}
          aria-hidden="true"
          className={cn(
            "absolute cursor-grab rounded-full bg-primary/30 [print-color-adjust:exact] group-data-dragging/range:cursor-grabbing forced-colors:bg-[Highlight]",
            vertical ? "inset-x-2 min-h-px" : "inset-y-2 min-w-px",
          )}
          style={
            vertical
              ? { top: `${first}%`, bottom: `${round(100 - last)}%` }
              : { insetInlineStart: `${first}%`, insetInlineEnd: `${round(100 - last)}%` }
          }
        />
      ) : null}
      {([LOW, HIGH] as const).map((grip) => (
        <span
          key={grip}
          data-slot={`${slot}-grip`}
          className={cn(
            "absolute flex size-6 items-center justify-center rounded-full",
            vertical
              ? "start-0 -translate-y-1/2 cursor-ns-resize"
              : "top-0 -translate-x-1/2 cursor-ew-resize",
          )}
          style={vertical ? { top: `${places[grip]}%` } : { insetInlineStart: `${places[grip]}%` }}
        >
          <input
            ref={(input) => {
              inputs.current[grip] = input;
            }}
            type="range"
            data-slot={`${slot}-input`}
            aria-label={`${label}, ${grip === LOW ? lowLabel : highLabel}`}
            aria-orientation={orientation}
            aria-valuetext={formatValue(ends[grip])}
            min={grip === LOW ? min : low}
            max={grip === LOW ? high : max}
            step="any"
            value={ends[grip]}
            disabled={empty}
            onKeyDown={onKeyDown(grip)}
            onChange={onChange(grip)}
            // The band takes the pointer: a press on so small a slider would set it to anything.
            className="peer pointer-events-none absolute inset-0 m-0 size-full appearance-none opacity-0"
          />
          <span
            data-slot={`${slot}-dot`}
            aria-hidden="true"
            className={cn(
              "pointer-events-none rounded-full border bg-card peer-focus-visible:ring-(length:--glowyx-ring-width,3px) peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background forced-colors:border-[ButtonText] forced-colors:peer-focus-visible:outline-2 forced-colors:peer-focus-visible:outline-offset-2 forced-colors:peer-focus-visible:outline-[Highlight]",
              narrowed
                ? "size-3 border-2 border-primary"
                : "size-2 border-muted-foreground group-hover/range:border-primary",
              empty && "opacity-0",
            )}
          />
        </span>
      ))}
      {narrowed ? (
        <span
          data-slot={`${slot}-values`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-1 grid text-foreground text-xs tabular-nums leading-4",
            vertical
              ? cn(
                  "inset-y-0 w-max max-w-32 grid-rows-[minmax(max-content,var(--range-before))_minmax(0,1fr)_minmax(max-content,var(--range-after))]",
                  side === "end" ? "start-full" : "end-full justify-items-end",
                )
              : cn(
                  "inset-x-0 grid-cols-[minmax(max-content,var(--range-before))_minmax(0,1fr)_minmax(max-content,var(--range-after))]",
                  side === "end" ? "top-full" : "bottom-full",
                ),
          )}
          style={
            {
              "--range-before": `${first}%`,
              "--range-after": `${round(100 - last)}%`,
            } as CSSProperties
          }
        >
          {inOrder.map((grip, i) => (
            <span
              key={grip}
              data-slot={`${slot}-value`}
              className={cn(
                "max-w-32 truncate rounded-xs bg-card/85 px-1 forced-colors:bg-[Canvas]",
                vertical
                  ? i === 0
                    ? "row-start-1 self-end"
                    : "row-start-3 self-start"
                  : i === 0
                    ? "col-start-1 justify-self-end"
                    : "col-start-3 justify-self-start",
              )}
            >
              <bdi>{formatValue(ends[grip])}</bdi>
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
