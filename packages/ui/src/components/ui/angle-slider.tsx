"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type UsePointerDragOptions, usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { arcPath, pointOnCircle } from "../../lib/arc-path.js";
import { FormValue, type FormValueField } from "./form-value.js";

const TURN = 360;
/** How near to a `snap` value the pointer is caught, in degrees. */
const CATCH = 5;
/** So near to the middle, as a part of the radius, the angle jumps about and a drag waits. */
const MIDDLE = 0.15;

const within = (number: number, least: number, most: number) =>
  Math.min(Math.max(number, least), most);
const turned = (degrees: number) => ((degrees % TURN) + TURN) % TURN;
const placesOf = (number: number) => /\.(\d+)$/.exec(String(number))?.[1]?.length ?? 0;

export interface AngleSliderChangeDetails {
  /** What changed it: the pointer, a key, or the number that was typed in the middle. */
  reason: "drag" | "keyboard" | "input";
  event: Event;
}

export interface AngleSliderOwnProps {
  /** The value: degrees, unless `min` and `max` say otherwise. */
  value?: number | undefined;
  /** The value at the start, and after a form's reset. Default: `min`. */
  defaultValue?: number | undefined;
  /** Runs with each new value, many times in a drag. */
  onValueChange?: ((value: number, details: AngleSliderChangeDetails) => void) | undefined;
  /** Runs once at the end of a drag, after each key, and when a typed number is finished. */
  onValueCommitted?: ((value: number, details: AngleSliderChangeDetails) => void) | undefined;
  /** Default `0`. */
  min?: number | undefined;
  /** On a full circle that wraps it is the same place as `min`, and the value there is `min`. Default `360`. */
  max?: number | undefined;
  /** Default `1`. */
  step?: number | undefined;
  /** Values that catch the pointer within 5 degrees, unless Alt is held. */
  snap?: readonly number[] | undefined;
  /** Where `min` is, in degrees: 0 is at the top, as in CSS. Default `0`, and `225` for a knob. */
  startAngle?: number | undefined;
  /** Where `max` is. Default: once around to `startAngle`, and `135` for a knob. */
  endAngle?: number | undefined;
  /** Which way the value grows, in every writing direction. Default `"clockwise"`. */
  direction?: "clockwise" | "counter" | undefined;
  /** Whether a full circle goes on from its end to its start. A part of a circle never does. Default `true`. */
  wrap?: boolean | undefined;
  /** A dial with a hand, a knob to turn, or a ring that fills. Default `"dial"`. */
  variant?: "dial" | "knob" | "ring" | undefined;
  /** 64, 112 or 160px across. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Values that get a tick. Default: every 30 degrees of a dial, and none on a knob or a ring. */
  marks?: readonly number[] | undefined;
  /** Writes the value, in the middle and for screen readers. Default "45°", said as "45 degrees", or the number alone where the values aren't degrees. */
  format?: ((value: number) => string) | undefined;
  /** The language of the number. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The name in the form's data. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  disabled?: boolean | undefined;
  /** Can be focused and is sent, but not changed. */
  readOnly?: boolean | undefined;
}

export type AngleSliderProps = AngleSliderOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AngleSliderOwnProps>;

type Variant = "dial" | "knob" | "ring";
type Size = "sm" | "md" | "lg";
type Reason = AngleSliderChangeDetails["reason"];

interface Shape {
  /** The track, as distances from the middle in percent of the width. */
  inner: number;
  outer: number;
  /** How far out the thumb stands. */
  thumb: number;
  ticks: readonly [from: number, to: number];
}

/** The track is 4, 6 or 8px thick at the three sizes. */
const thickness: Record<Size, number> = { sm: 6.25, md: 5.4, lg: 5 };
const outside: Record<Variant, Record<Size, number>> = {
  dial: { sm: 0, md: 0, lg: 0 },
  // The thumb stands over the track on both sides, and stays inside the box.
  ring: { sm: 41, md: 44, lg: 45 },
  knob: { sm: 45, md: 45, lg: 45 },
};

function shapeOf(variant: Variant, size: Size): Shape {
  const outer = outside[variant][size];
  const inner = outer - thickness[size];
  if (variant === "dial") return { inner: 0, outer: 0, thumb: 36, ticks: [45, 48] };
  if (variant === "knob") return { inner, outer, thumb: 27, ticks: [47, 50] };
  return { inner, outer, thumb: (inner + outer) / 2, ticks: [inner - 6, inner - 2.5] };
}

interface Context {
  current: number;
  text: string;
  variant: Variant;
  size: Size;
  shape: Shape;
  angleOf: (value: number) => number;
  change: (value: number, reason: Reason, event: Event) => void;
  commit: (reason: Reason, event: Event) => void;
  field: FormValueField;
  labels: Pick<HTMLAttributes<HTMLElement>, "aria-label" | "aria-labelledby" | "aria-describedby">;
  min: number;
  max: number;
  step: number;
  readOnly: boolean;
  locale: Intl.LocalesArgument;
}

const AngleSliderContext = createContext<Context | null>(null);

function useAngleSlider(part: string): Context {
  const context = useContext(AngleSliderContext);
  if (!context) throw new Error(`${part} has to be inside AngleSlider.`);
  return context;
}

const gripSize = {
  knob: { sm: "size-2", md: "size-2.5", lg: "size-3" },
  other: { sm: "size-4", md: "size-5", lg: "size-6" },
};
const focusRing = [
  "transition-shadow duration-150 motion-reduce:transition-none",
  "group-has-[[role=slider]:focus-visible]/angle:ring-(length:--glowyx-ring-width,3px) group-has-[[role=slider]:focus-visible]/angle:ring-ring group-has-[[role=slider]:focus-visible]/angle:ring-offset-[length:var(--glowyx-ring-offset,2px)] group-has-[[role=slider]:focus-visible]/angle:ring-offset-background",
  "forced-colors:group-has-[[role=slider]:focus-visible]/angle:outline-2 forced-colors:group-has-[[role=slider]:focus-visible]/angle:outline-offset-2",
];

/** Whether a `<fieldset>` around the element is disabled, which only the browser knows about. */
function useInDisabledFieldset(ref: RefObject<HTMLElement | null>): boolean {
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    const report = () => setDisabled(Boolean(ref.current?.closest("fieldset:disabled")));
    const observer = new MutationObserver(report);
    let fieldset = ref.current?.closest("fieldset");
    for (; fieldset; fieldset = fieldset.parentElement?.closest("fieldset"))
      observer.observe(fieldset, { attributeFilter: ["disabled"] });
    report();
    return () => observer.disconnect();
  }, [ref]);
  return disabled;
}

/** What is drawn, and the thumb. In a component of its own, for the hooks that need what the Field says. */
function Face({
  context,
  variant,
  marks,
  thumb,
  valueText,
  ends,
  drag,
  onKeyDown,
  children,
}: {
  context: Context;
  variant: Variant;
  marks: readonly number[];
  thumb: Ref<HTMLSpanElement>;
  valueText: string | undefined;
  /** The angles of the track, and the most a screen reader hears. */
  ends: { start: number; end: number; most: number };
  drag: UsePointerDragOptions;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  const { current, size, shape, angleOf, field, labels, min, readOnly } = context;
  const pointer = usePointerDrag(drag);
  const { inner, outer } = shape;
  const angle = angleOf(current);
  const spot = pointOnCircle(angle, shape.thumb);
  const track = { inner, outer, corner: Number.POSITIVE_INFINITY };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the focus come to the slider in it
    <div
      data-slot="angle-slider-face"
      data-invalid={field["aria-invalid"] && ""}
      data-disabled={field.disabled ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      // Or the words around a disabled one pass for text that is only too pale.
      aria-disabled={field.disabled || undefined}
      className="group/angle relative isolate size-full"
      onFocus={field.onFocus}
      onBlur={field.onBlur}
    >
      <div
        {...pointer}
        data-slot="angle-slider-area"
        className={cn(
          "absolute inset-0 rounded-full",
          drag.disabled || "cursor-(--glowyx-cursor-action,pointer) data-dragging:cursor-grabbing",
        )}
      >
        {variant !== "ring" && (
          <span
            data-slot="angle-slider-disc"
            className={cn(
              "absolute rounded-full border bg-card group-data-readonly/angle:bg-muted forced-colors:group-data-disabled/angle:border-[GrayText]",
              variant === "dial"
                ? "inset-0 border-input shadow-xs group-data-invalid/angle:border-destructive"
                : [
                    "inset-[14%] border-border shadow-md group-data-readonly/angle:shadow-none",
                    focusRing,
                  ],
            )}
          />
        )}
        <svg
          aria-hidden="true"
          data-slot="angle-slider-drawing"
          viewBox="-50 -50 100 100"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          {variant === "dial" ? (
            // From the middle, unless the value stands there.
            <path
              data-slot="angle-slider-hand"
              d={`M0 0L${spot.x} ${spot.y}`}
              strokeWidth={3}
              strokeLinecap="round"
              className="stroke-primary group-has-[[data-slot=angle-slider-value]]/angle:hidden group-data-readonly/angle:stroke-muted-foreground forced-colors:stroke-[Highlight] forced-colors:group-data-disabled/angle:stroke-[GrayText]"
            />
          ) : (
            <>
              <path
                data-slot="angle-slider-track"
                d={arcPath({ start: ends.start, end: ends.end, ...track })}
                className="fill-input group-data-invalid/angle:fill-destructive/40 forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] forced-colors:group-data-disabled/angle:stroke-[GrayText]"
              />
              <path
                data-slot="angle-slider-range"
                d={arcPath({ start: ends.start, end: angle, ...track })}
                className={cn(
                  "fill-primary [print-color-adjust:exact] group-data-readonly/angle:fill-muted-foreground forced-colors:fill-[Highlight] forced-colors:group-data-disabled/angle:fill-[GrayText]",
                  variant === "knob" &&
                    "drop-shadow-[0_0_4px_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*70%),transparent)]",
                )}
              />
            </>
          )}
        </svg>
        <span
          ref={thumb}
          role="slider"
          data-slot="angle-slider-thumb"
          id={field.id}
          tabIndex={field.disabled ? undefined : 0}
          aria-valuemin={min}
          aria-valuemax={ends.most}
          aria-valuenow={current}
          aria-valuetext={valueText}
          aria-invalid={field["aria-invalid"]}
          aria-disabled={field.disabled || undefined}
          aria-readonly={readOnly || undefined}
          {...labels}
          onKeyDown={onKeyDown}
          // 24px, whatever is drawn in it, and above the middle and its number: a knob's dot is near to both.
          className="absolute z-1 flex size-6 -translate-1/2 items-center justify-center rounded-full focus-visible:outline-hidden"
          style={placeOf(spot)}
          suppressHydrationWarning
        >
          <span
            data-slot="angle-slider-grip"
            className={cn(
              "rounded-full forced-colors:border-[Canvas] forced-colors:bg-[ButtonText] forced-colors:group-data-disabled/angle:bg-[GrayText]",
              gripSize[variant === "knob" ? "knob" : "other"][size],
              variant === "knob"
                ? [
                    "bg-primary group-data-invalid/angle:bg-destructive group-data-readonly/angle:bg-muted-foreground",
                    // A state's colour outranks the one above, and would come out as the page's own.
                    "forced-colors:group-data-invalid/angle:bg-[ButtonText] forced-colors:group-data-readonly/angle:bg-[ButtonText]",
                  ]
                : [
                    "border-2 border-primary bg-background shadow-xs group-data-invalid/angle:border-destructive group-data-readonly/angle:border-muted-foreground",
                    // Forced colours paint over the red, so the thumb itself changes.
                    "forced-colors:group-data-invalid/angle:border-[ButtonText] forced-colors:group-data-invalid/angle:border-dashed forced-colors:group-data-invalid/angle:bg-[Canvas]",
                    focusRing,
                  ],
            )}
          />
        </span>
      </div>
      {/* The angle is wild so near to the middle: a press does nothing here, and a finger scrolls the page. */}
      <div data-slot="angle-slider-middle" className="absolute inset-1/4 rounded-full" />
      {marks.map((mark) => (
        <AngleSliderMark key={mark} value={mark} />
      ))}
      {children}
    </div>
  );
}

/** A place around the middle, in percent of the width. Never mirrored: an angle is the same whichever way people read. */
const placeOf = ({ x, y }: { x: number; y: number }): CSSProperties => ({
  left: `${50 + x}%`,
  top: `${50 + y}%`,
});

/**
 * Turns a hand or a knob to choose an angle or an amount. It is the slider itself: name it with a
 * FieldLabel or an `aria-label`. `className`, `ref` and the rest of the props go to the element
 * around it.
 */
export const AngleSlider = forwardRef<HTMLDivElement, AngleSliderProps>(function AngleSlider(
  {
    value,
    defaultValue,
    onValueChange,
    onValueCommitted,
    min = 0,
    max = 360,
    step: givenStep = 1,
    snap = [],
    variant = "dial",
    size = "md",
    startAngle = variant === "knob" ? 225 : 0,
    endAngle = variant === "knob" ? 135 : startAngle + TURN,
    direction = "clockwise",
    wrap = true,
    marks,
    format,
    locale: ownLocale,
    name,
    form,
    disabled,
    readOnly = false,
    className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [held, setHeld] = useResetValue(key, value, defaultValue ?? min);
  const locale = useFormatLocale(ownLocale);
  const thumb = useRef<HTMLSpanElement>(null);
  const inDisabled = useInDisabledFieldset(thumb);

  const step = givenStep > 0 ? givenStep : 1;
  const range = Math.max(max - min, 0);
  const way = direction === "counter" ? -1 : 1;
  /** How far it is from `min` to `max`, in degrees. */
  const sweep = turned((endAngle - startAngle) * way) || TURN;
  const wraps = wrap && sweep === TURN && range > 0;
  const places = Math.max(placesOf(step), placesOf(min));

  /** A value that can be: in the range, or on a circle the same place in the first turn. */
  const fit = (wanted: number) => {
    if (!Number.isFinite(wanted)) return min;
    if (!wraps) return within(wanted, min, max);
    const past = (((wanted - min) % range) + range) % range;
    // Taken from the value only where it left the range, or 0.1 would come back as 0.10000000000000009.
    return wanted >= min && wanted < max ? wanted : Number((min + past).toFixed(places + 6));
  };
  /** How many steps a circle that wraps has. After the last comes `min`, also where they don't fit in. */
  const count = Math.max(Math.ceil(range / step - 1e-9), 1);
  const onStep = (wanted: number) => {
    const steps = Math.round((wanted - min) / step);
    const at = wraps ? ((steps % count) + count) % count : steps;
    return fit(Number((min + at * step).toFixed(places)));
  };

  const current = fit(held);
  const shareOf = (at: number) => (range > 0 ? (at - min) / range : 0);
  const angleOf = (at: number) => startAngle + way * shareOf(at) * sweep;

  // Two moves of the pointer can come before a render, so what was asked for last is kept here.
  const latest = useRef(current);
  /** Draws again after each change, or a value that its owner refused would stay in `latest`. */
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  useIsomorphicLayoutEffect(() => {
    latest.current = current;
  });
  /** The drag: the way from `min` in degrees, which can go past both ends, and where it began. */
  const going = useRef({ travel: 0, from: 0, moved: false });

  const change = (wanted: number, reason: Reason, event: Event) => {
    const next = fit(wanted);
    if (next === latest.current) return;
    latest.current = next;
    setHeld(next);
    redraw();
    onValueChange?.(next, { reason, event });
  };
  const commit = (reason: Reason, event: Event) =>
    onValueCommitted?.(latest.current, { reason, event });

  /** Where the pointer is, as degrees from `min` in the direction the value grows, and how far out. */
  const pointerAt = (event: PointerEvent) => {
    const box = thumb.current?.parentElement?.getBoundingClientRect();
    if (!box) return null;
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    if (Math.hypot(x, y) < (box.width / 2) * MIDDLE) return null;
    const angle = (Math.atan2(x, -y) * 180) / Math.PI;
    return turned((angle - startAngle) * way);
  };

  const follow = (event: PointerEvent) => {
    const at = pointerAt(event);
    if (at === null) return;
    const drag = going.current;
    if (drag.moved) {
      // The shorter way from where it was. So a finger that goes on past an end stays past it, and
      // the value doesn't jump from the most to the least across the gap.
      const by = turned(at - drag.travel + TURN / 2) - TURN / 2;
      drag.travel += by;
      if (drag.travel > sweep + TURN) drag.travel -= TURN;
      if (drag.travel < -TURN) drag.travel += TURN;
    } else {
      // A press in the gap belongs to the end that is nearer.
      drag.travel = at > sweep && TURN - at < at - sweep ? at - TURN : at;
      drag.moved = true;
    }
    const travel = wraps ? turned(drag.travel) : within(drag.travel, 0, sweep);
    const caught = event.altKey
      ? undefined
      : snap.find((stop) => {
          const away = Math.abs(turned(shareOf(stop) * sweep - travel + TURN / 2) - TURN / 2);
          return away <= CATCH && (wraps || (stop >= min && stop <= max));
        });
    change(caught ?? onStep(min + (travel / sweep) * range), "drag", event);
  };

  /** The most: on a circle that wraps the last step before it is at `min` again. */
  const last = wraps ? onStep(min + (count - 1) * step) : max;
  /** So many steps on. From a value between two of them, the first goes to the next one that way. */
  const stepped = (from: number, steps: number) => {
    const at = (from - min) / step;
    const start = steps > 0 ? Math.floor(at + 1e-9) : Math.ceil(at - 1e-9);
    return onStep(min + (start + steps) * step);
  };
  /** Ten steps, but no more than a quarter of the way. */
  const page = Math.min(10, Math.max(1, Math.round(range / step / 4)));
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (readOnly || event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = event.shiftKey ? page : 1;
    const from = latest.current;
    const next = {
      // Right is more from right to left as well: the circle isn't mirrored.
      ArrowUp: stepped(from, arrow),
      ArrowRight: stepped(from, arrow),
      ArrowDown: stepped(from, -arrow),
      ArrowLeft: stepped(from, -arrow),
      PageUp: stepped(from, page),
      PageDown: stepped(from, -page),
      Home: min,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const { nativeEvent } = event;
    change(next, "keyboard", nativeEvent);
    if (latest.current !== from) commit("keyboard", nativeEvent);
  };

  const inDegrees = range === TURN;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(current);
  const text = format?.(current) ?? (inDegrees ? `${number}°` : number);
  const spoken = format
    ? text
    : inDegrees
      ? `${number} ${current === 1 ? "degree" : "degrees"}`
      : undefined;

  const ticks =
    marks ??
    (variant === "dial" && range > 0
      ? Array.from({ length: 12 }, (_, i) => min + (range * i) / 12)
      : []);

  return (
    <div
      ref={ref}
      data-slot="angle-slider"
      data-variant={variant}
      data-size={size}
      className={cn(
        "relative box-content shrink-0",
        {
          sm: "size-(--glowyx-angle-slider-size,--spacing(16))",
          md: "size-(--glowyx-angle-slider-size,--spacing(28))",
          lg: "size-(--glowyx-angle-slider-size,--spacing(40))",
        }[size],
        // Room for the words around it, which are short: a number or the point of a compass.
        "has-[[data-slot=angle-slider-mark-label]]:px-9 has-[[data-slot=angle-slider-mark-label]]:py-7",
        "has-[input:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[input:disabled]:opacity-50 forced-colors:has-[input:disabled]:opacity-100",
        className,
      )}
      {...props}
    >
      <FormValue
        value={String(current)}
        name={name}
        form={form}
        disabled={disabled || inDisabled}
        readOnly={readOnly}
        focusRef={thumb}
      >
        {(field) => {
          const wrong = field.invalid || ariaInvalid === true || ariaInvalid === "true";
          const context: Context = {
            current,
            text,
            variant,
            size,
            shape: shapeOf(variant, size),
            angleOf,
            change,
            commit,
            field: { ...field, "aria-invalid": wrong || undefined },
            labels: {
              "aria-label": ariaLabel,
              "aria-labelledby":
                ariaLabelledBy ?? (ariaLabel ? undefined : field["aria-labelledby"]),
              "aria-describedby": ariaDescribedBy ?? field["aria-describedby"],
            },
            min,
            max,
            step,
            readOnly,
            locale,
          };
          return (
            <AngleSliderContext.Provider value={context}>
              <Face
                context={context}
                variant={variant}
                marks={ticks}
                thumb={thumb}
                valueText={spoken}
                ends={{
                  start: startAngle,
                  end: startAngle + way * sweep,
                  most: Math.max(current, last),
                }}
                drag={{
                  disabled: field.disabled || readOnly,
                  touch: "claim",
                  onStart: () => {
                    going.current = { travel: 0, from: latest.current, moved: false };
                    thumb.current?.focus({ preventScroll: true });
                  },
                  onMove: ({ event }) => follow(event),
                  onEnd: ({ event, canceled }) => {
                    if (canceled) change(going.current.from, "drag", event);
                    else if (latest.current !== going.current.from) commit("drag", event);
                  },
                }}
                onKeyDown={onKeyDown}
              >
                {children}
              </Face>
            </AngleSliderContext.Provider>
          );
        }}
      </FormValue>
    </div>
  );
});

export interface AngleSliderMarkOwnProps {
  /** Where it stands. */
  value: number;
  /** A short word outside the circle, such as "N" or "0". Without it there is only a tick. */
  children?: ReactNode | undefined;
}

export type AngleSliderMarkProps = AngleSliderMarkOwnProps &
  Omit<HTMLAttributes<HTMLSpanElement>, keyof AngleSliderMarkOwnProps>;

/**
 * A tick at a value of an AngleSlider, with a word beside it if it has one. `className`, `ref` and the
 * rest of the props go to the word, or to the tick where there is none.
 */
export const AngleSliderMark = forwardRef<HTMLSpanElement, AngleSliderMarkProps>(
  function AngleSliderMark({ value, children, className, style, ...props }, ref) {
    const { angleOf, shape } = useAngleSlider("AngleSliderMark");
    const angle = angleOf(value);
    const [from, to] = shape.ticks;
    const { x, y } = pointOnCircle(angle, 1);
    const hasWord = children !== undefined;
    return (
      <>
        <span
          aria-hidden="true"
          data-slot="angle-slider-mark"
          className="pointer-events-none absolute inset-0"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span
            ref={hasWord ? undefined : ref}
            data-slot="angle-slider-tick"
            className={cn(
              "absolute inset-x-0 mx-auto w-px bg-muted-foreground forced-colors:bg-[CanvasText]",
              !hasWord && className,
            )}
            style={{
              top: `${50 - to}%`,
              height: `${to - from}%`,
              ...(hasWord ? undefined : style),
            }}
            {...(hasWord ? undefined : props)}
          />
        </span>
        {hasWord && (
          <span
            ref={ref}
            // The slider says its value, and a word without its place says nothing.
            aria-hidden="true"
            data-slot="angle-slider-mark-label"
            className={cn(
              "pointer-events-none absolute whitespace-nowrap text-muted-foreground text-xs tabular-nums leading-none",
              className,
            )}
            style={{
              ...placeOf({ x: x * 50, y: y * 50 }),
              // It touches the circle with the side that is turned to it, 6px away.
              transform: `translate(calc(${x * 50 - 50}% + ${x * 6}px), calc(${y * 50 - 50}% + ${y * 6}px))`,
              ...style,
            }}
            {...props}
          >
            {children}
          </span>
        )}
      </>
    );
  },
);

export interface AngleSliderValueOwnProps {
  /** Makes the number a field to type in, which wants the size `"md"` or `"lg"`. Default `false`. */
  input?: boolean | undefined;
  /** Writes it in another way. It isn't called for an input. Default: what `format` gives. */
  children?: ((text: string, value: number) => ReactNode) | undefined;
}

export type AngleSliderValueProps = AngleSliderValueOwnProps &
  Omit<HTMLAttributes<HTMLSpanElement>, keyof AngleSliderValueOwnProps>;

const valueText = { sm: "text-xs", md: "text-lg", lg: "text-2xl" };

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** The value in the middle of an AngleSlider. */
export const AngleSliderValue = forwardRef<HTMLSpanElement, AngleSliderValueProps>(
  function AngleSliderValue({ input = false, children, className, ...props }, ref) {
    const context = useAngleSlider("AngleSliderValue");
    const { current, text, variant, size, change, commit, field, labels, min, max, step } = context;
    return (
      <span
        ref={ref}
        // The slider says it already.
        aria-hidden={input ? undefined : true}
        data-slot="angle-slider-value"
        className={cn(
          // Only the field itself takes the pointer.
          "pointer-events-none absolute inset-1/4 flex items-center justify-center font-medium tabular-nums",
          // Between a knob's dot on one side and on the other.
          input && variant === "knob" && "inset-x-[28%]",
          valueText[size],
          className,
        )}
        suppressHydrationWarning
        {...props}
      >
        {input ? (
          // The Field belongs to the slider: without one of its own the input would take its label and its name.
          <BaseField.Root render={contentsOnly}>
            <BaseNumberField.Root
              value={current}
              min={min}
              max={max}
              step={step}
              locale={context.locale}
              format={{ maximumFractionDigits: 6 }}
              disabled={field.disabled}
              readOnly={context.readOnly}
              // A number out of the range is one that isn't finished: leaving the field settles it.
              onValueChange={(next, { event }) => {
                if (next !== null && next >= min && next <= max) change(next, "input", event);
              }}
              onValueCommitted={(_, { event }) => commit("input", event)}
              render={contentsOnly}
            >
              <BaseNumberField.Input
                data-slot="angle-slider-input"
                {...labels}
                aria-invalid={field["aria-invalid"]}
                className={cn(
                  "pointer-events-auto h-8 w-full min-w-0 rounded-(--glowyx-radius-field,--theme(--radius-md)) border-(length:--glowyx-line,1px) border-input bg-background px-1 text-center text-foreground outline-none selection:bg-primary selection:text-primary-foreground",
                  "focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring read-only:bg-muted aria-invalid:border-destructive",
                  size === "lg" ? "text-xl" : "text-base",
                )}
              />
            </BaseNumberField.Root>
          </BaseField.Root>
        ) : (
          (children?.(text, current) ?? text)
        )}
      </span>
    );
  },
);
