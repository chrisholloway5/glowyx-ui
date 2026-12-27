"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type Ref,
  type RefAttributes,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormReset, useOwnerValue, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  moveThumb,
  SliderContext,
  type SliderDetails,
  type SliderMarkEntry,
  type SliderScale,
  sliderMath,
  sliderPoint,
} from "../../lib/slider-math.js";

export interface SliderOwnProps {
  /** An accessible name for each thumb, in order. Needed for every thumb of a range. One thumb can take its name from SliderLabel or `aria-label` instead. */
  thumbLabels?: readonly string[] | undefined;
  /** A ref to the first thumb's input, for moving the focus to the slider from code. `ref` is the root element, which can't take the focus. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** The colour of the filled part. `gradient` runs through two of the theme's lights. Default `"primary"`. */
  tone?: "primary" | "gradient" | "neutral" | undefined;
  /** The thickness of the track and the thumb's width: 16, 20 or 24px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** With one thumb, the value the fill begins at, as 0 for a balance from -50 to 50. Default: `min`. */
  startPoint?: number | undefined;
  /**
   * Uneven steps, for values that grow faster and faster. A list of stops, from `min` to `max`, stands
   * at equal distances: `[10, 100, 1000, 10000]`. Or two functions, `toValue` and `toPosition`,
   * where a position goes from 0 to 1.
   */
  scale?: SliderScale | undefined;
  /** What a screen reader says for a value. Default: the label of a mark there, or the formatted number. */
  getAriaValueText?: ((formattedValue: string, value: number, index: number) => string) | undefined;
}

export type { SliderScale } from "../../lib/slider-math.js";

/** `Value` is a number for one thumb, or a list of numbers with one entry per thumb. */
export type SliderProps<Value extends number | readonly number[] = number | readonly number[]> =
  Omit<BaseSlider.Root.Props<Value>, keyof SliderOwnProps> & SliderOwnProps;

const headerClasses = [
  "flex items-start justify-between gap-3",
  // With marks or a bubble among the children, all of them lie in the slider's own box, so that those
  // can stand above and below the track.
  "has-[[data-slider-row]]:contents",
  "has-[[data-slider-row]]:[&>[data-slot=slider-label]]:min-w-20 has-[[data-slider-row]]:[&>[data-slot=slider-label]]:flex-1",
  "has-[[data-slider-row]]:[&>[data-slot=slider-value][data-slot]]:ms-auto has-[[data-slider-row]]:[&>[data-slot=slider-value][data-slot]]:flex-initial",
  // The value takes what the label leaves. Short of room it wraps first, down to 5rem or its longest
  // word, so that a one-word label stays whole. Only then does the label wrap. A value on its own, or
  // with a width or flex class of the user's, is left as it is.
  "[&>[data-slot=slider-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:max-w-max",
  "[&>[data-slot=slider-value]:not(:only-child,[class*='w-'],[class*='flex-'],[class*='basis-'],[class*='grow'])]:flex-[1_0_5rem]",
].join(" ");

const trackClasses = [
  "w-full rounded-(--glowyx-slider-radius,calc(var(--radius)*4)) bg-input select-none data-[orientation=vertical]:h-full",
  // The range and the thumbs are inside the track, and inherit this: their colours are the value.
  "[print-color-adjust:exact]",
  // The edge is drawn on top of the track, so that a thumb at either end stays flush with it.
  "forced-colors:before:absolute forced-colors:before:inset-0 forced-colors:before:rounded-[inherit] forced-colors:before:border forced-colors:before:border-[CanvasText] forced-colors:data-disabled:before:border-[GrayText]",
].join(" ");

const rangeClasses = [
  "rounded-(--glowyx-slider-radius,calc(var(--radius)*4)) select-none",
  // It covers the track's edge, so it has the same one.
  "forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Highlight]",
  "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:bg-[GrayText]",
].join(" ");

const thumbClasses = [
  "rounded-(--glowyx-slider-radius,calc(var(--radius)*4)) border-(length:--glowyx-slider-thumb-line,var(--glowyx-line-strong,2px)) bg-background shadow-xs select-none",
  "transition-[box-shadow] duration-150 motion-reduce:transition-none",
  "has-[:focus-visible]:outline-hidden has-[:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[:focus-visible]:ring-offset-background",
  "data-invalid:border-destructive data-invalid:ring-(length:--glowyx-ring-width,3px) data-invalid:ring-destructive/25",
  // Focused while invalid: the ring turns full-strength red, so focus still shows.
  "data-invalid:has-[:focus-visible]:ring-destructive",
  // The rim keeps it apart from the range and from a second thumb.
  "forced-colors:border-[Canvas] forced-colors:bg-[ButtonText] forced-colors:data-disabled:bg-[GrayText]",
  // Forced colours paint over the red and draw no ring, so the thumb itself changes.
  "forced-colors:data-invalid:border-[ButtonText] forced-colors:data-invalid:border-dashed forced-colors:data-invalid:bg-[Canvas]",
  "forced-colors:data-disabled:data-invalid:border-[GrayText] forced-colors:data-disabled:data-invalid:bg-[Canvas]",
].join(" ");

// The inset is half a thumb: at both ends the thumb stays inside the track.
const sizeClasses = {
  sm: {
    root: "[--glowyx-slider-inset:calc(var(--glowyx-slider-thumb,--spacing(4))/2)]",
    track:
      "h-(--glowyx-slider-track,--spacing(1)) data-[orientation=vertical]:w-(--glowyx-slider-track,--spacing(1))",
    thumb: "size-(--glowyx-slider-thumb,--spacing(4))",
  },
  md: {
    root: "[--glowyx-slider-inset:calc(var(--glowyx-slider-thumb,--spacing(5))/2)]",
    track:
      "h-(--glowyx-slider-track,--spacing(1.5)) data-[orientation=vertical]:w-(--glowyx-slider-track,--spacing(1.5))",
    thumb: "size-(--glowyx-slider-thumb,--spacing(5))",
  },
  lg: {
    root: "[--glowyx-slider-inset:calc(var(--glowyx-slider-thumb,--spacing(6))/2)]",
    track:
      "h-(--glowyx-slider-track,--spacing(2)) data-[orientation=vertical]:w-(--glowyx-slider-track,--spacing(2))",
    thumb: "size-(--glowyx-slider-thumb,--spacing(6))",
  },
};

const toneClasses = {
  primary: {
    range: "bg-(--glowyx-slider-fill,--theme(--color-primary))",
    thumb: "border-(color:--glowyx-slider-fill,--theme(--color-primary))",
  },
  gradient: {
    range: [
      "bg-linear-to-r from-[var(--glow-1,oklch(0.58_0.22_265))] to-[var(--glow-2,oklch(0.7_0.19_30))] rtl:bg-linear-to-l",
      "data-[orientation=vertical]:bg-linear-to-t forced-colors:bg-none",
    ].join(" "),
    // A faint light round it, in the dark only.
    thumb:
      "border-primary shadow-[0_0_0.75rem_color-mix(in_oklab,var(--glow-1,transparent)_calc(60%_*_var(--glow-dark,0)),transparent)]",
  },
  neutral: { range: "bg-foreground", thumb: "border-foreground" },
};

const layoutClasses = {
  horizontal: [
    "has-[[data-slider-row]]:flex-row has-[[data-slider-row]]:flex-wrap has-[[data-slider-row]]:items-center",
    "has-[[data-slider-row]]:justify-between has-[[data-slider-row]]:gap-x-3",
    // A row without a height still has a gap on both sides.
    "has-[[data-slider-row=over]]:[&>[data-slot=slider-control]]:-mt-2",
  ].join(" "),
  // The track stays in the middle, with the bubble before it and the marks behind it.
  vertical: [
    "has-[[data-slider-row]]:grid has-[[data-slider-row]]:grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] has-[[data-slider-row]]:justify-items-center has-[[data-slider-row]]:gap-x-0",
    "[&>[data-slot=slider-header]>:not([data-slider-row])]:col-span-full",
  ].join(" "),
};

const isSame = (a: number | readonly number[], b: number | readonly number[]) =>
  String(a) === String(b);

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    className,
    children,
    thumbLabels,
    inputRef,
    tone = "primary",
    size = "md",
    startPoint,
    scale,
    getAriaValueText,
    value: valueProp,
    defaultValue,
    onValueChange,
    onValueCommitted,
    min = 0,
    max = 100,
    step = 1,
    largeStep = 10,
    minStepsBetweenValues = 0,
    orientation = "horizontal",
    thumbAlignment = "edge",
    thumbCollisionBehavior = "push",
    format,
    locale: localeProp,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef, { busy: "[data-dragging]" });
  const initial = defaultValue ?? min;
  const [current, setCurrent] = useResetValue(
    key,
    useOwnerValue(valueProp, initial),
    initial,
    isSame,
  );
  const values = (Array.isArray(current) ? [...(current as number[])] : [current as number])
    .map((one) => Math.min(Math.max(one, min), max))
    .sort((a, b) => a - b);
  const count = values.length;
  const vertical = orientation === "vertical";
  // A single thumb is the control, so it takes the name and the description that would otherwise stop at the group.
  const single = count === 1;
  const namesThumb = single && thumbLabels?.[0] === undefined;
  const hasChildren = Children.toArray(children).length > 0;
  /** The newest value, which may not be drawn yet when it is committed. */
  const latest = useRef<number | readonly number[] | null>(null);
  const [labelText, setLabel] = useState<string>();
  const [marks, setMarks] = useState<readonly SliderMarkEntry[]>([]);
  const addMark = useCallback((mark: SliderMarkEntry) => {
    setMarks((others) => [...others, mark]);
    return () => setMarks((others) => others.filter((other) => other !== mark));
  }, []);
  const stops = useMemo(
    () =>
      marks
        .filter((mark) => mark.snap)
        .map((mark) => mark.value)
        .sort((a, b) => a - b),
    [marks],
  );
  const math = useMemo(
    () => sliderMath({ min, max, step, largeStep, scale, stops }),
    [min, max, step, largeStep, scale, stops],
  );
  // With even steps Base UI does all of it. Else it only says what was pressed, and we say which
  // value that means. It draws the thumbs of an uneven scale in the wrong place too.
  const chooses = math.uneven || stops.length > 0;

  const locale = useFormatLocale(localeProp);
  const formatted = (one: number) => new Intl.NumberFormat(locale, format).format(one);
  const textAt = (one: number) => marks.find((mark) => mark.value === one && mark.text)?.text;
  const nameOf = (index: number) =>
    thumbLabels?.[index] ?? (single ? (label ?? labelText) : undefined);

  const apply = (next: number | readonly number[], details: SliderDetails) => {
    if (isSame(next, current)) return false;
    onValueChange?.(next as number & number[], details);
    if (details.isCanceled) return false;
    latest.current = next;
    setCurrent(next);
    return true;
  };
  const move = (index: number, to: number, push: boolean, details: SliderDetails) => {
    const gap = step * minStepsBetweenValues;
    let target = to;
    // A gap from the neighbour may end between two marks. So only a mark beyond it will do, and
    // there is no pushing.
    const isTight = gap > 0 && stops.length > 0;
    if (isTight) {
      const [before = -Infinity, after = Infinity] = [values[index - 1], values[index + 1]];
      const free = stops.filter((stop) => Math.min(stop - before, after - stop) > gap - 1e-9);
      const [nearest] = free.sort((a, b) => Math.abs(a - to) - Math.abs(b - to));
      if (nearest === undefined) return false;
      target = nearest;
    }
    const next = moveThumb(values, index, target, { min, max, gap, push: push && !isTight });
    return apply(Array.isArray(current) ? next : (next[0] as number), details);
  };
  /** What a value from Base UI means, which counts evenly from `min` to `max`. */
  const choose = (raw: number, now: number, { reason, event }: SliderDetails) => {
    const direction = raw > now ? 1 : -1;
    if (reason === "keyboard") {
      const { key: pressed, shiftKey } = event as KeyboardEvent;
      if (pressed === "Home" || pressed === "End") return math.nearest(raw);
      return math.byKey(now, direction, shiftKey || pressed.startsWith("Page"));
    }
    if (reason !== "input-change") return math.atPosition((raw - min) / (max - min));
    // A screen reader's own gesture, or voice control. Never nothing at all.
    const near = math.nearest(raw);
    return near === now ? math.byKey(now, direction, false) : near;
  };

  const from = startPoint === undefined || !single ? undefined : math.position(startPoint);
  const placed = values.map(math.position);
  const at = placed[count - 1] as number;
  let fill: CSSProperties | undefined;
  if (from !== undefined || math.uneven) {
    const first = single ? Math.min(from ?? 0, at) : (placed[0] as number);
    const last = Math.max(from ?? 0, at);
    // At its own ends the fill reaches those of the track, and at a thumb the middle of that.
    const start = first === 0 && single ? "0%" : sliderPoint(first);
    const end = last === 1 && at !== 1 ? "100%" : sliderPoint(last);
    fill = {
      visibility: "visible",
      [vertical ? "bottom" : "insetInlineStart"]: start,
      [vertical ? "height" : "width"]: `calc(${end} - ${start})`,
    };
  }

  return (
    <SliderContext.Provider
      value={{
        values,
        min,
        max,
        step,
        startPoint: single ? startPoint : undefined,
        vertical,
        format,
        locale,
        position: math.position,
        nearest: math.nearest,
        formatted,
        textOf: (one) => textAt(one) ?? formatted(one),
        nameOf,
        change: (index, to, details) => move(index, math.nearest(to), false, details),
        commit: (details) => onValueCommitted?.((latest.current ?? current) as number, details),
        addMark,
        setLabel,
      }}
    >
      <BaseSlider.Root
        key={key}
        ref={ref}
        data-slot="slider"
        data-tone={tone}
        data-size={size}
        value={current as number}
        onValueChange={(next: number | readonly number[], details) => {
          if (!chooses) {
            apply(next, details);
            return;
          }
          const index = details.activeThumbIndex;
          const raw = Array.isArray(next) ? next[index] : next;
          const push =
            !/^(keyboard|input)/.test(details.reason) && thumbCollisionBehavior !== "none";
          const to = choose(raw, values[index] as number, details);
          // Said to Base UI, so that a press that changes nothing isn't committed either.
          if (!move(index, to, push, details) && !details.isCanceled) details.cancel();
        }}
        onValueCommitted={(next: number | readonly number[], details) =>
          onValueCommitted?.((chooses ? (latest.current ?? current) : next) as number, details)
        }
        min={min}
        max={max}
        step={chooses ? math.fine : step}
        largeStep={largeStep}
        minStepsBetweenValues={chooses ? 0 : minStepsBetweenValues}
        thumbCollisionBehavior={chooses ? "push" : thumbCollisionBehavior}
        orientation={orientation}
        format={format}
        locale={localeProp}
        thumbAlignment={thumbAlignment}
        aria-label={namesThumb ? undefined : label}
        aria-labelledby={namesThumb ? undefined : labelledBy}
        aria-describedby={single ? undefined : describedBy}
        className={mergeClassName(
          [
            "flex w-full flex-col gap-2 data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50",
            // Its parts turn grey instead.
            "forced-colors:data-disabled:opacity-100",
            "group/slider relative",
            layoutClasses[orientation],
            thumbAlignment === "center" ? "[--glowyx-slider-inset:0px]" : sizeClasses[size].root,
          ],
          className,
        )}
        // On the group too, or its label and its value pass for text that is only too pale. Only Base UI
        // knows whether a Field disables it.
        render={(rootProps, { disabled }) => (
          <div {...rootProps} aria-disabled={disabled || undefined} />
        )}
        {...props}
      >
        {hasChildren ? (
          <div data-slot="slider-header" className={headerClasses}>
            {children}
          </div>
        ) : null}
        <BaseSlider.Control
          data-slot="slider-control"
          // A finger that drags along it moves the thumb, and not a drawer around it.
          data-base-ui-swipe-ignore={vertical ? "y" : "x"}
          className="order-2 flex w-full touch-none select-none items-center py-2 data-[orientation=vertical]:h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:justify-center data-[orientation=vertical]:px-2 data-[orientation=vertical]:py-0"
        >
          <BaseSlider.Track
            data-slot="slider-track"
            className={cn(trackClasses, sizeClasses[size].track)}
          >
            <BaseSlider.Indicator
              data-slot="slider-range"
              className={cn(rangeClasses, toneClasses[tone].range)}
              style={fill}
            />
            {Array.from({ length: count }, (_, index) => (
              <BaseSlider.Thumb
                // The thumbs are positional and never reorder.
                // biome-ignore lint/suspicious/noArrayIndexKey: index is the thumb's identity
                key={index}
                index={index}
                inputRef={index === 0 ? inputRef : undefined}
                data-slot="slider-thumb"
                aria-label={namesThumb ? label : thumbLabels?.[index]}
                aria-labelledby={namesThumb ? labelledBy : undefined}
                aria-describedby={single ? describedBy : undefined}
                getAriaValueText={
                  getAriaValueText ??
                  (marks.some((mark) => mark.text)
                    ? (formatted, one) => textAt(one) ?? formatted
                    : undefined)
                }
                className={cn(thumbClasses, sizeClasses[size].thumb, toneClasses[tone].thumb)}
                style={
                  math.uneven
                    ? {
                        visibility: "visible",
                        [vertical ? "bottom" : "insetInlineStart"]: sliderPoint(
                          placed[index] as number,
                        ),
                      }
                    : undefined
                }
              />
            ))}
          </BaseSlider.Track>
        </BaseSlider.Control>
      </BaseSlider.Root>
    </SliderContext.Provider>
  );
  // forwardRef loses the value's type, which onValueChange has to hand back.
}) as <Value extends number | readonly number[]>(
  props: SliderProps<Value> & RefAttributes<HTMLDivElement>,
) => ReactElement;

// A name without spaces, such as a file's, wraps and leaves the value its place.
const longText = "min-w-0 wrap-anywhere";
const disabledText = "forced-colors:data-disabled:text-[GrayText]";

export type SliderLabelProps = BaseSlider.Label.Props;

export const SliderLabel = forwardRef<HTMLDivElement, SliderLabelProps>(function SliderLabel(
  { className, ...props },
  forwardedRef,
) {
  const setLabel = useContext(SliderContext)?.setLabel;
  const own = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(forwardedRef, own);
  // For the name of a SliderInput. After every render, as the words may be another component's.
  useIsomorphicLayoutEffect(() => setLabel?.(own.current?.textContent ?? undefined));
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Slider.Label links to its thumbs through the Slider root's context
    <BaseSlider.Label
      ref={ref}
      data-slot="slider-label"
      className={mergeClassName([labelClasses, longText, disabledText], className)}
      {...props}
    />
  );
});

export type SliderValueProps = BaseSlider.Value.Props;

export const SliderValue = forwardRef<HTMLOutputElement, SliderValueProps>(function SliderValue(
  { className, ...props },
  ref,
) {
  return (
    <BaseSlider.Value
      ref={ref}
      data-slot="slider-value"
      suppressHydrationWarning
      className={mergeClassName(
        // The label's line height, so that their first lines stand on one baseline.
        ["text-end text-muted-foreground text-sm leading-snug tabular-nums", disabledText],
        className,
      )}
      {...props}
    />
  );
});
