"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Slider as BaseSlider, type SliderRoot } from "@base-ui/react/slider";
import { cn } from "cn";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { changeDetails } from "../../lib/change-details.js";
import {
  SliderContext,
  type SliderContextValue,
  type SliderDetails,
  sliderPoint,
} from "../../lib/slider-math.js";
import { NumberField, type NumberFieldProps } from "./number-field.js";

function useSlider(part: string): SliderContextValue {
  const context = useContext(SliderContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside a Slider.`);
  return context;
}

/** The words in a label, or `undefined` when there is something else in it too. */
function wordsOf(label: ReactNode): string | undefined {
  const parts = Children.toArray(label);
  if (parts.length === 0) return undefined;
  if (!parts.every((part) => typeof part === "string" || typeof part === "number")) {
    return undefined;
  }
  return parts.join("");
}

/** Every step, or every 2nd, 5th, 10th … when there are more than 50: closer, they would be a grey line. */
function stepsOf({ min, max, step }: SliderContextValue): number[] {
  const count = Math.floor((max - min) / step + 1e-9);
  if (!Number.isFinite(count) || count < 1) return [];
  let every = 1;
  for (let unit = 1; count / every > 50; unit *= 10) {
    every = [unit, unit * 2, unit * 5].find((size) => count / size <= 50) ?? unit * 10;
  }
  return Array.from({ length: Math.floor(count / every) + 1 }, (_, i) =>
    Number((min + i * every * step).toPrecision(12)),
  );
}

interface Span {
  start: number;
  end: number;
}

const touch = (a: Span, b: Span, gap: number) => a.start < b.end + gap && b.start < a.end + gap;

/**
 * Hides labels that would touch, and moves one that would stick out at an end back inside. Written
 * past React, which knows of neither: it depends on nothing but sizes.
 */
function fitLabels(row: HTMLElement, vertical: boolean): void {
  const labels = [...row.querySelectorAll<HTMLElement>("[data-slot=slider-mark-label]")];
  for (const label of labels) label.style.transform = "";
  const box = row.getBoundingClientRect();
  const spans = labels
    .map((label) => {
      const { left, right, top, bottom } = label.getBoundingClientRect();
      if (vertical) return { label, start: top, end: bottom, by: 0 };
      const by = Math.max(box.left - left, 0) || Math.min(box.right - right, 0);
      return { label, start: left + by, end: right + by, by };
    })
    // By their middles: a long label at an end may begin before its neighbour.
    .sort((a, b) => a.start + a.end - b.start - b.end);

  const gap = vertical ? 0 : 6;
  let every = 1;
  let kept = spans;
  while (kept.some((span, i) => i > 0 && touch(kept[i - 1] as Span, span, gap))) {
    every *= 2;
    const n = every;
    kept = spans.filter((_, i) => i % n === 0);
  }
  const shown = new Set(kept);
  if (every > 1) {
    // The one that is chosen, then those at the ends, take the place of any other.
    const first = spans.filter(({ label }) => label.dataset.current !== undefined);
    for (const end of [spans[0], spans[spans.length - 1]]) {
      if (end && !first.some((other) => touch(other, end, gap))) first.push(end);
    }
    for (const span of kept) {
      if (first.some((other) => touch(other, span, gap))) shown.delete(span);
    }
    for (const span of first) shown.add(span);
  }
  for (const span of spans) {
    const { label, by } = span;
    if (Math.abs(by) > 0.5) label.style.transform = `translateX(${by}px)`;
    label.toggleAttribute("data-crowded", !shown.has(span));
  }
}

/** Runs `fit` before each paint in which something may have changed, and when the element's size does. */
function useFit(ref: RefObject<HTMLElement | null>, fit: (element: HTMLElement) => void): void {
  const latest = useRef(fit);
  useIsomorphicLayoutEffect(() => {
    latest.current = fit;
    if (ref.current) fit(ref.current);
  });
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(() => latest.current(element));
    sizes.observe(element);
    // A web font that arrives later makes the words wider and nothing else.
    const { fonts } = element.ownerDocument;
    const refit = () => latest.current(element);
    fonts?.addEventListener?.("loadingdone", refit);
    return () => {
      sizes.disconnect();
      fonts?.removeEventListener?.("loadingdone", refit);
    };
  }, [ref]);
}

const SnapContext = createContext(false);

export interface SliderMarksOwnProps {
  /** Where the marks stand, or `"steps"` for one at every step, thinned out above 50. */
  values?: readonly number[] | "steps" | undefined;
  /**
   * What is written at the marks: a list in their order, a function of the value, or `true` for the
   * formatted number. A label that is only text is also what a screen reader says for the value.
   * Default: nothing.
   */
  labels?: boolean | readonly ReactNode[] | ((value: number) => ReactNode) | undefined;
  /** Whether the thumb stops at the marks only. Default `false`. */
  snap?: boolean | undefined;
}

export type SliderMarksProps = ComponentPropsWithoutRef<"div"> & SliderMarksOwnProps;

/**
 * Marks below the track, or beside an upright one. Put it straight into a Slider. Labels that would
 * touch each other make room: every second one goes, and the ends and the chosen one stay. Its
 * children are SliderMarks of your own, beside those of `values` or instead of them.
 */
export const SliderMarks = forwardRef<HTMLDivElement, SliderMarksProps>(function SliderMarks(
  { values, labels = false, snap = false, className, children, ...props },
  forwardedRef,
) {
  const slider = useSlider("SliderMarks");
  const { vertical } = slider;
  const own = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(forwardedRef, own);
  useFit(own, (row) => fitLabels(row, vertical));
  const list = values === "steps" ? stepsOf(slider) : (values ?? []);
  const labelOf = (value: number, index: number): ReactNode => {
    if (typeof labels === "function") return labels(value);
    if (typeof labels === "boolean") return labels ? slider.formatted(value) : null;
    return labels[index];
  };
  return (
    <SnapContext.Provider value={snap}>
      <div
        ref={ref}
        data-slot="slider-marks"
        data-slider-row="marks"
        // The thumb says the same in its value text.
        aria-hidden="true"
        className={cn(
          "pointer-events-none order-3 grid text-muted-foreground text-xs/4 tabular-nums",
          vertical
            ? "col-start-3 min-w-1.5 grid-cols-[max-content] self-stretch justify-self-start"
            : "-mt-2 w-full grid-cols-[minmax(0,1fr)]",
          className,
        )}
        {...props}
      >
        {list.map((value, index) => (
          <SliderMark key={value} value={value} suppressHydrationWarning>
            {labelOf(value, index)}
          </SliderMark>
        ))}
        {children}
      </div>
    </SnapContext.Provider>
  );
});

export interface SliderMarkOwnProps {
  /** Where it stands. One outside the slider's `min` and `max` isn't drawn. */
  value: number;
  /** Its label. Pressing it moves the nearest thumb there. */
  children?: ReactNode | undefined;
}

export type SliderMarkProps = Omit<ComponentPropsWithoutRef<"span">, "children"> &
  SliderMarkOwnProps;

/** One mark, in SliderMarks. */
export const SliderMark = forwardRef<HTMLSpanElement, SliderMarkProps>(function SliderMark(
  { value, className, children, ...props },
  ref,
) {
  const slider = useSlider("SliderMark");
  const snap = useContext(SnapContext);
  const { min, max, values, vertical, startPoint, position, addMark } = slider;
  const text = wordsOf(children);
  const isInside = value >= min && value <= max;
  useIsomorphicLayoutEffect(
    () => (isInside ? addMark({ value, text, snap }) : undefined),
    [addMark, isInside, value, text, snap],
  );
  if (!isInside) return null;

  const at = position(value);
  const first = values[0] as number;
  const last = values[values.length - 1] as number;
  const from = values.length > 1 ? first : Math.min(startPoint ?? min, last);
  const isFilled = value >= from && value <= Math.max(startPoint ?? min, last);
  const isCurrent = values.includes(value);
  const place = { [vertical ? "bottom" : "insetInlineStart"]: sliderPoint(at) };

  const press = ({ nativeEvent, currentTarget }: MouseEvent) => {
    if (currentTarget.closest("[data-slot=slider]")?.hasAttribute("data-disabled")) return;
    // The nearest thumb. Of two in one place, the one that can go there.
    let index = 0;
    values.forEach((one, i) => {
      const nearer =
        Math.abs(position(one) - at) - Math.abs(position(values[index] as number) - at);
      if (nearer < 0 || (nearer === 0 && value > one)) index = i;
    });
    const details = changeDetails<SliderDetails>("track-press", nativeEvent, {
      activeThumbIndex: index,
    });
    if (slider.change(index, value, details)) {
      slider.commit({ reason: "track-press", event: nativeEvent });
    }
  };

  return (
    <span
      ref={ref}
      data-slot="slider-mark"
      data-filled={isFilled ? "" : undefined}
      data-current={isCurrent ? "" : undefined}
      className={cn(
        "group/mark relative grid min-w-0 [grid-area:1/1]",
        vertical ? "ps-3" : "pt-2.5",
        className,
      )}
      {...props}
    >
      <span
        data-slot="slider-mark-tick"
        style={place}
        className={cn(
          "absolute rounded-full bg-input group-data-filled/mark:bg-primary",
          "group-data-[tone=neutral]/slider:group-data-filled/mark:bg-foreground",
          "forced-colors:bg-[CanvasText] forced-colors:group-data-filled/mark:bg-[Highlight]",
          "forced-colors:group-data-[tone=neutral]/slider:group-data-filled/mark:bg-[Highlight]",
          vertical
            ? "start-0 h-0.5 w-1.5 translate-y-1/2"
            : "top-0 h-1.5 w-0.5 -translate-x-1/2 rtl:translate-x-1/2",
        )}
      />
      {children != null && children !== false && children !== "" ? (
        // The keys do the same on the thumb.
        // biome-ignore lint/a11y/useKeyWithClickEvents: a shortcut for a mouse
        // biome-ignore lint/a11y/noStaticElementInteractions: hidden from screen readers
        <span
          data-slot="slider-mark-label"
          data-current={isCurrent ? "" : undefined}
          onClick={press}
          // Beside an edge by a margin: moved from where it would stand, Firefox lets the page scroll to that place.
          style={
            vertical ? place : at > 0 && at < 1 ? { marginInlineStart: sliderPoint(at) } : undefined
          }
          className={cn(
            "pointer-events-auto relative w-max max-w-full cursor-(--glowyx-cursor-action,pointer) select-none wrap-break-word",
            "group-data-current/mark:text-foreground data-crowded:pointer-events-none data-crowded:invisible",
            "group-data-disabled/slider:pointer-events-none forced-colors:group-data-disabled/slider:text-[GrayText]",
            vertical ? "translate-y-1/2 self-end" : "text-center",
            // At an end it begins where the slider does. A short one is still in the middle of its tick.
            !vertical &&
              at === 0 &&
              "min-w-[calc(2*var(--glowyx-slider-inset))] justify-self-start",
            !vertical && at === 1 && "min-w-[calc(2*var(--glowyx-slider-inset))] justify-self-end",
            !vertical &&
              at > 0 &&
              at < 1 &&
              "-translate-x-1/2 justify-self-start rtl:translate-x-1/2",
          )}
          suppressHydrationWarning={props.suppressHydrationWarning}
        >
          {children}
        </span>
      ) : null}
    </span>
  );
});

/** Keeps the bubbles inside the window, and shows one for both when two would touch. */
function fitBubbles(row: HTMLElement): void {
  const { clientWidth: room } = row.ownerDocument.documentElement;
  const spans = [...row.children].map((child) => {
    const pill = child.firstElementChild as HTMLElement;
    // The bubble has no width of its own: it is the point its words stand around.
    const middle = child.getBoundingClientRect().left;
    const half = pill.offsetWidth / 2;
    const by = Math.max(4 - (middle - half), 0) || Math.min(room - 4 - (middle + half), 0);
    pill.style.transform = by ? `translateX(${by}px)` : "";
    return { start: middle - half + by, end: middle + half + by };
  });
  const [first, second, both] = spans;
  row.toggleAttribute("data-joined", Boolean(first && second && both && touch(first, second, 4)));
}

const bubbleShown = {
  always: "",
  drag: [
    "scale-90 opacity-0 group-data-dragging/slider:scale-100 group-data-dragging/slider:opacity-100",
    "group-has-[[data-slot=slider-thumb]_:focus-visible]/slider:scale-100 group-has-[[data-slot=slider-thumb]_:focus-visible]/slider:opacity-100",
  ].join(" "),
  hover:
    "group-has-[[data-slot=slider-control]:hover]/slider:scale-100 group-has-[[data-slot=slider-control]:hover]/slider:opacity-100",
};

const twoValues = (from: string, to: string) => `${from} to ${to}`;

export interface SliderBubbleOwnProps {
  /**
   * When it shows: while a thumb is dragged or has the focus of the keyboard, also when a mouse is over
   * the slider, or always. Default `"drag"`.
   */
  show?: "drag" | "hover" | "always" | undefined;
  /** What it says for a value. Default: the label of a mark there, or the slider's own format. */
  format?: ((value: number) => ReactNode) | undefined;
  /** What the one bubble says that stands for two values close together. Default: "20 to 24". */
  rangeLabel?: ((from: string, to: string) => string) | undefined;
}

export type SliderBubbleProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  SliderBubbleOwnProps;

/**
 * The value in a small bubble above each thumb, or beside it on an upright slider. Put it straight
 * into a Slider. `className` goes to the row that holds the bubbles.
 */
export const SliderBubble = forwardRef<HTMLDivElement, SliderBubbleProps>(function SliderBubble(
  { show = "drag", format, rangeLabel = twoValues, className, ...props },
  forwardedRef,
) {
  const { values, vertical, position, textOf } = useSlider("SliderBubble");
  const own = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(forwardedRef, own);
  useFit(own, (row) => {
    if (!vertical) fitBubbles(row);
  });
  const [first, second] = values as [number, number];
  const bubbles = values.map((value, index) => ({
    key: String(index),
    at: position(value),
    words: format ? format(value) : textOf(value),
  }));
  if (values.length === 2 && !vertical) {
    const [from, to] = [first, second].map((value) => {
      const words = format?.(value);
      return typeof words === "string" ? words : textOf(value);
    }) as [string, string];
    bubbles.push({
      key: "both",
      at: Number(((position(first) + position(second)) / 2).toFixed(5)),
      words: from === to ? from : rangeLabel(from, to),
    });
  }
  return (
    <div
      ref={ref}
      data-slot="slider-bubbles"
      // "over" takes no room: it covers what is above the track for as long as it shows.
      data-slider-row={show === "always" ? "bubbles" : "over"}
      aria-hidden="true"
      className={cn(
        "group/bubbles pointer-events-none relative z-10 order-1",
        vertical ? "col-start-1 w-full self-stretch" : "w-full",
        show === "always" && (vertical ? "min-w-12" : "h-6"),
        className,
      )}
      {...props}
    >
      {bubbles.map(({ key, at, words }) => (
        <span
          key={key}
          data-slot="slider-bubble"
          style={{ [vertical ? "bottom" : "insetInlineStart"]: sliderPoint(at) }}
          className={cn(
            "absolute flex items-center justify-center",
            "transition-[opacity,scale] duration-[120ms] motion-reduce:transition-none",
            vertical ? "end-2 h-0 translate-y-0 justify-end" : "bottom-0 w-0 origin-bottom",
            show === "hover" && bubbleShown.drag,
            bubbleShown[show],
            key === "both"
              ? "invisible group-data-joined/bubbles:visible"
              : "group-data-joined/bubbles:invisible",
          )}
        >
          <span
            data-slot="slider-bubble-text"
            className={cn(
              "relative z-10 shrink-0 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-background text-xs/4 tabular-nums",
              "forced-colors:border",
            )}
            suppressHydrationWarning
          >
            {words}
          </span>
          <span
            data-slot="slider-bubble-point"
            className={cn(
              "absolute size-2 rotate-45 rounded-[1px] bg-foreground forced-colors:hidden",
              vertical ? "-end-1" : "-bottom-1",
            )}
          />
        </span>
      ))}
    </div>
  );
});

const exactValue = (name: string) => `${name}, exact value`;

export interface SliderInputOwnProps {
  /** Which thumb it belongs to: 0 for the first. Default `0`. */
  index?: number | undefined;
  /**
   * Its accessible name, or a function that makes it from the thumb's. Default: "Price from, exact
   * value".
   */
  label?: string | ((name: string) => string) | undefined;
}

export type SliderInputProps = Omit<
  NumberFieldProps,
  | "value"
  | "defaultValue"
  | "min"
  | "max"
  | "name"
  | "form"
  | "required"
  | "disabled"
  | "allowOutOfRange"
  | "aria-label"
> &
  SliderInputOwnProps;

/**
 * A number field for a thumb's exact value. Put it into a Slider. The thumb follows as soon as no
 * further digit could be meant, and on Enter or when the focus leaves. The form gets the slider's
 * value only.
 */
export const SliderInput = forwardRef<HTMLDivElement, SliderInputProps>(
  function SliderInput(props, ref) {
    // What the slider has from its Field, such as `disabled`, only Base UI knows, and tells its parts.
    return (
      <BaseSlider.Value
        render={(_, state) => <ExactValue {...props} forwardedRef={ref} state={state} />}
      />
    );
  },
);

function ExactValue({
  index = 0,
  label = exactValue,
  state,
  forwardedRef,
  className,
  size = "sm",
  step,
  format,
  locale,
  onValueChange,
  onValueCommitted,
  onKeyDown,
  ...props
}: SliderInputProps & {
  state: SliderRoot.State;
  forwardedRef: ForwardedRef<HTMLDivElement>;
}): ReactElement {
  const slider = useSlider("SliderInput");
  const { min, max, values } = slider;
  const value = values[index] ?? min;
  // Past its neighbour a thumb can't go.
  const low = values[index - 1] ?? min;
  const high = values[index + 1] ?? max;
  /** What is typed and not yet the slider's. `undefined` when nobody is typing. */
  const [draft, setDraft] = useState<number | null>();
  const name = slider.nameOf(index);

  const take = (next: number, details: object) =>
    // The same object, so that `cancel` from the slider's owner reaches the field as well.
    slider.change(
      index,
      Math.min(Math.max(next, low), high),
      Object.assign(details, {
        reason: "input-change",
        activeThumbIndex: index,
      }) as unknown as SliderDetails,
    );
  /** "1" may become "120". It is what is meant once another digit would lead out of the slider. */
  const isWhole = (next: number) =>
    next >= low && next <= high && (next * 10 > high || next * 10 < low);

  return (
    // A field of its own, or it would take the name, the label and the errors of the slider's.
    <BaseField.Root
      data-slot="slider-input"
      disabled={state.disabled}
      invalid={state.valid === false}
      className="relative ms-auto w-32 max-w-full shrink-0"
    >
      <NumberField
        aria-label={typeof label === "string" ? label : name && label(name)}
        size={size}
        step={step ?? slider.step}
        format={format ?? slider.format}
        locale={locale ?? slider.locale}
        {...props}
        ref={forwardedRef}
        className={className}
        min={low}
        max={high}
        // Typed text comes as it is. "1" would else be taken for the minimum at once.
        allowOutOfRange
        value={draft === undefined ? value : draft}
        onValueChange={(next, details) => {
          onValueChange?.(next, details);
          if (details.isCanceled) return;
          if (details.reason === "input-blur") return;
          const isTyped = details.reason.startsWith("input") || details.reason === "none";
          setDraft(isTyped ? next : undefined);
          if (next !== null && (!isTyped || isWhole(next))) take(next, details);
        }}
        onValueCommitted={(next, details) => {
          onValueCommitted?.(next, details);
          setDraft(undefined);
          if (next !== null) {
            take(
              next,
              changeDetails<SliderDetails>("input-change", details.event, {
                activeThumbIndex: index,
              }),
            );
            slider.commit({ reason: "input-change", event: details.event as InputEvent });
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          commitOnEnter(event, draft !== undefined);
        }}
      />
    </BaseField.Root>
  );
}

/** Leaves the field and comes back, since a number field takes over what was typed when it is left. */
function commitOnEnter({ key, target, nativeEvent }: KeyboardEvent, isTyping: boolean): void {
  if (key !== "Enter" || !isTyping || nativeEvent.isComposing) return;
  const input = target as HTMLInputElement;
  if (input.localName !== "input") return;
  input.blur();
  input.focus();
}
