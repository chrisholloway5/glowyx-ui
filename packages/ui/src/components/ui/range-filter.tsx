"use client";

import { Field as BaseField } from "@base-ui/react/field";
import type { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { changeDetails } from "../../lib/change-details.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import {
  SliderContext,
  type SliderDetails,
  type SliderScale,
  sliderMath,
} from "../../lib/slider-math.js";
import { Fieldset } from "./field.js";
import { NumberField } from "./number-field.js";
import { Slider } from "./slider.js";
import { SliderBubble } from "./slider-scale.js";

/** From and to. `null` is an open end: `[50, null]` is everything from 50. */
export type RangeFilterValue = readonly [from: number | null, to: number | null];

/** What changed the range: a slider's or a number field's details, with `reason`, `event` and `cancel`. */
export type RangeFilterDetails = SliderDetails | BaseNumberField.Root.ChangeEventDetails;

/** What the sentence about the bars is made from. */
export interface RangeFilterSummary {
  /** How many lie in the range. */
  inside: number;
  total: number;
  /** Where the range begins and ends, formatted. An open end is the words of `open`. */
  from: string;
  to: string;
  /** `false` when an end lies in the middle of a bar, so that `inside` is an estimate. */
  isExact: boolean;
}

export interface RangeFilterLabels {
  /** The first field. Default `"From"`. */
  from: string;
  /** The second field. Default `"To"`. */
  to: string;
  /** The name of the slider's first thumb. Default `"Lowest"`. */
  lowest: string;
  /** The name of the slider's second thumb. Default `"Highest"`. */
  highest: string;
  /** What an open end says. Gets the limit, formatted. Default: `"0"` for `from`, `"500+"` for `to`. */
  open: (limit: string, end: "from" | "to") => string;
  /** What stands below the slider when there is nothing to choose. Default `"All at 20"`. */
  equal: (value: string) => string;
  /** The message when `from` is above `to`, with `swapOnBlur={false}`. */
  crossed: string;
  /** What the bars say to a screen reader. Default `"128 of 340 between 20 and 80"`. */
  summary: (summary: RangeFilterSummary) => string;
  /** What stands in place of the bars when all counts are 0. Default `"No results"`. */
  empty: string;
}

const count = (value: number) => value.toLocaleString("en-US");

const english: RangeFilterLabels = {
  from: "From",
  to: "To",
  lowest: "Lowest",
  highest: "Highest",
  open: (limit, end) => (end === "from" ? limit : `${limit}+`),
  equal: (value) => `All at ${value}`,
  crossed: "“From” can't be more than “To”.",
  summary: ({ inside, total, from, to, isExact }) =>
    `${isExact ? "" : "About "}${count(inside)} of ${count(total)} between ${from} and ${to}`,
  empty: "No results",
};

type Ends = [from: number | null, to: number | null];

interface RangeFilterContextValue {
  value: RangeFilterValue;
  /** How often its form was reset. */
  resets: number;
  /** What the slider shows: inside the limits, in order, and with a number at an open end. */
  shown: [number, number];
  /** The limits as they were given, and as the slider has them. */
  given: readonly [number | undefined, number | undefined];
  min: number;
  max: number;
  step: number;
  largeStep: number;
  format: Intl.NumberFormatOptions | undefined;
  locale: Intl.LocalesArgument | undefined;
  scale: SliderScale | undefined;
  size: FieldSize;
  variant: FieldVariant | undefined;
  invalid: boolean;
  swapOnBlur: boolean;
  labels: RangeFilterLabels;
  /** One end in words. */
  textOf: (end: 0 | 1) => string;
  /** `false` when the owner said no. */
  change: (value: RangeFilterValue, details: RangeFilterDetails) => boolean;
  commit: (details: RangeFilterCommitDetails) => void;
}

const RangeFilterContext = createContext<RangeFilterContextValue | null>(null);

function useRangeFilter(part: string): RangeFilterContextValue {
  const context = useContext(RangeFilterContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside a RangeFilter.`);
  return context;
}

const isSame = (a: RangeFilterValue, b: RangeFilterValue) => a[0] === b[0] && a[1] === b[1];

/** What ended a change: letting go of a thumb, a key, leaving a field or Enter. */
export interface RangeFilterCommitDetails {
  reason: string;
  event: Event;
}

export interface RangeFilterOwnProps {
  /** From and to. `null` is an open end. */
  value?: RangeFilterValue | undefined;
  /** The range to begin with, and to go back to when a form resets. Default `[null, null]`. */
  defaultValue?: RangeFilterValue | undefined;
  /** Called while a thumb is dragged, and when a typed number is taken over. */
  onValueChange?: ((value: RangeFilterValue, details: RangeFilterDetails) => void) | undefined;
  /** Called once at the end of a change: search here. */
  onValueCommitted?:
    | ((value: RangeFilterValue, details: RangeFilterCommitDetails) => void)
    | undefined;
  /** Where the slider begins. A thumb there means an open end. Default `0`. */
  min?: number | undefined;
  /** Where the slider ends. A thumb there means an open end. Default `100`. */
  max?: number | undefined;
  /** The slider's step, and that of the arrow keys in the fields. Any number can be typed. Default `1`. */
  step?: number | undefined;
  /** How numbers are written, as `{ style: "currency", currency: "EUR" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of the numbers. Default: the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Uneven steps, as Slider's `scale`: a list of stops at equal distances, or two functions. */
  scale?: SliderScale | undefined;
  /** The names of both ends in a form. An open end sends nothing. */
  names?: readonly [from: string, to: string] | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Puts two crossed numbers in order when the focus leaves the fields. With `false` they stay, with a message. Default `true`. */
  swapOnBlur?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Default `false`. */
  invalid?: boolean | undefined;
  /** The size of the fields and the slider. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look of the fields. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, in English unless you give others. */
  labels?: Partial<RangeFilterLabels> | undefined;
}

export type RangeFilterProps = Omit<
  ComponentPropsWithoutRef<"fieldset">,
  keyof RangeFilterOwnProps
> &
  RangeFilterOwnProps;

/**
 * Holds a range with two ends, for the filters of a list. Its parts are free: fields, a slider and
 * bars, each once. It is a `Fieldset`, so a `FieldsetLegend` inside names it.
 */
export const RangeFilter = forwardRef<HTMLFieldSetElement, RangeFilterProps>(function RangeFilter(
  {
    value: valueProp,
    defaultValue = [null, null],
    onValueChange,
    onValueCommitted,
    min: givenMin,
    max: givenMax,
    step = 1,
    format,
    locale: localeProp,
    scale,
    names,
    form,
    swapOnBlur = true,
    disabled = false,
    invalid = false,
    size = "md",
    variant,
    labels: ownLabels,
    children,
    ...props
  },
  forwardedRef,
) {
  const { key, ref } = useFormReset(forwardedRef);
  const [value, setValue] = useResetValue(key, valueProp, defaultValue, isSame);
  const locale = useFormatLocale(localeProp);
  /** The newest value, which may not be drawn yet when it is committed. `null` when it has been. */
  const uncommitted = useRef<RangeFilterValue | null>(null);
  const labels = { ...english, ...ownLabels };
  const min = givenMin ?? 0;
  const max = Math.max(givenMax ?? 100, min);
  const formatted = (one: number) => new Intl.NumberFormat(locale, format).format(one);
  const inside = (one: number) => Math.min(Math.max(one, min), max);
  const [from, to] = [inside(value[0] ?? min), inside(value[1] ?? max)];

  return (
    <RangeFilterContext.Provider
      value={{
        value,
        resets: key,
        shown: from > to ? [to, from] : [from, to],
        given: [givenMin, givenMax],
        min,
        max,
        step,
        // A tenth of the slider, in whole steps.
        largeStep: Math.max(Math.round((max - min) / 10 / step), 1) * step,
        format,
        locale: localeProp,
        scale,
        size,
        variant,
        invalid,
        swapOnBlur,
        labels,
        textOf: (end) =>
          value[end] === null
            ? labels.open(formatted(end ? max : min), end ? "to" : "from")
            : formatted(value[end]),
        change: (next, details) => {
          if (isSame(next, value)) return true;
          onValueChange?.(next, details);
          if (details.isCanceled) return false;
          uncommitted.current = next;
          setValue(next);
          return true;
        },
        commit: (details) => {
          const next = uncommitted.current;
          uncommitted.current = null;
          if (next) onValueCommitted?.(next, details);
        },
      }}
    >
      <Fieldset
        ref={ref}
        data-slot="range-filter"
        data-size={size}
        data-invalid={invalid ? "" : undefined}
        disabled={disabled}
        {...props}
      >
        {children}
        {names?.map(
          (name, end) =>
            value[end] != null && (
              // Both may have one name.
              <input
                key={end ? "to" : "from"}
                type="hidden"
                name={name}
                value={value[end]}
                form={form}
              />
            ),
        )}
      </Fieldset>
    </RangeFilterContext.Provider>
  );
});

const fieldHeight = { sm: "h-8", md: "h-10", lg: "h-11" };

type Drafts = [from: number | null | undefined, to: number | null | undefined];

const untouched: Drafts = [undefined, undefined];

const isCrossed = ([from, to]: RangeFilterValue) => from !== null && to !== null && from > to;

/** Leaves the field and comes back, since a number field takes over what was typed when it is left. */
function commitOnEnter({ key, target, nativeEvent }: KeyboardEvent): void {
  if (key !== "Enter" || nativeEvent.isComposing) return;
  const input = target as HTMLInputElement;
  input.blur();
  input.focus();
}

export type RangeFilterFieldsProps = Omit<ComponentPropsWithoutRef<"div">, "children">;

/**
 * Two number fields with a dash between them. What is typed is taken over on Enter and when the field
 * is left, and stays as it is, also outside the slider's limits. An empty field is an open end.
 */
export const RangeFilterFields = forwardRef<HTMLDivElement, RangeFilterFieldsProps>(
  function RangeFilterFields({ className, onBlur, onKeyDown, ...props }, ref) {
    const filter = useRangeFilter("RangeFilterFields");
    const { value, resets, given, labels, size, swapOnBlur } = filter;
    const messageId = useId();
    const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)] as const;
    /** What was typed and isn't the filter's yet. A ref too: leaving a field changes and settles it at once. */
    const drafts = useRef<Drafts>(untouched);
    const [drawn, setDrawn] = useState(untouched);
    const [refused, setRefused] = useState(false);
    const draft = (next: Drafts) => {
      drafts.current = next;
      setDrawn(next);
    };
    const [from, to] = value;
    // A new value, from the slider or the page, is newer than what was typed. And a reset of the form
    // forgets that.
    const [seen, setSeen] = useState({ from, to, resets });
    if (seen.from !== from || seen.to !== to || seen.resets !== resets) {
      setSeen({ from, to, resets });
      setDrawn(untouched);
      setRefused(false);
    }
    useIsomorphicLayoutEffect(() => {
      drafts.current = untouched;
    }, [from, to, resets]);

    const typed = (): Ends => {
      const [first, second] = drafts.current;
      return [first === undefined ? from : first, second === undefined ? to : second];
    };
    const wrong = refused && !swapOnBlur;
    useEffect(() => {
      // Stops a form that would send the last range that was right, and not what is on the page.
      for (const input of inputs) input.current?.setCustomValidity(wrong ? labels.crossed : "");
    });

    /** Between the two fields they may cross: whoever types 300 to 400 over 100 to 200 isn't done yet. */
    const settle = (reason: RangeFilterDetails["reason"], event: Event, hasLeft: boolean) => {
      if (drafts.current.every((one) => one === undefined)) return;
      const next = typed();
      const crossed = isCrossed(next);
      if (crossed && (!hasLeft || !swapOnBlur)) {
        setRefused(hasLeft);
        return;
      }
      draft(untouched);
      const details = changeDetails<RangeFilterDetails>(reason, event);
      if (filter.change(crossed ? [next[1], next[0]] : next, details)) {
        filter.commit({ reason, event });
      }
    };

    const field = (end: 0 | 1): ReactElement => {
      const limit = given[end];
      return (
        // A field of its own, or it would take the name, the label and the errors of one around the filter.
        <BaseField.Root
          data-slot="range-filter-field"
          invalid={filter.invalid || wrong}
          className="flex min-w-0 flex-col gap-1"
        >
          {/* biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Field.Label finds its control through the enclosing Field */}
          <BaseField.Label
            data-slot="range-filter-field-label"
            className="text-muted-foreground text-xs/4 wrap-break-word data-disabled:opacity-50"
          >
            {end ? labels.to : labels.from}
          </BaseField.Label>
          <NumberField
            inputRef={inputs[end]}
            size={size}
            variant={filter.variant}
            step={filter.step}
            largeStep={filter.largeStep}
            format={filter.format}
            locale={filter.locale}
            aria-describedby={wrong ? messageId : undefined}
            placeholder={
              limit === undefined || value[end] !== null ? undefined : filter.textOf(end)
            }
            // Its limits are left out: a number outside them is right here. So it can't know that no
            // minus is needed, and would open a keyboard with letters.
            inputMode={(given[0] ?? 0) < 0 ? undefined : "decimal"}
            allowOutOfRange
            value={drawn[end] === undefined ? value[end] : drawn[end]}
            onValueChange={(next, { reason }) => {
              let taken = next;
              if (!reason.startsWith("input") && reason !== "none" && next !== null) {
                // An arrow key starts at the limit, and stays inside.
                const start = typed()[end] === null ? (limit ?? next) : next;
                taken = Math.min(Math.max(start, given[0] ?? -Infinity), given[1] ?? Infinity);
              }
              const others = drafts.current;
              draft(end ? [others[0], taken] : [taken, others[1]]);
              if (!isCrossed(typed())) setRefused(false);
            }}
            onValueCommitted={(_, { reason, event }) => {
              // Leaving is for the whole group to see.
              if (!reason.startsWith("input")) settle(reason, event, false);
            }}
            // Two numbers in the width of a side bar leave no room for four buttons. The arrow keys stay.
            // Nobody hears the names of what is hidden, so they are signs that need no translation.
            decrementLabel="−"
            incrementLabel="+"
            className="px-0 text-start [&_[data-slot=number-field-decrement]]:hidden [&_[data-slot=number-field-increment]]:hidden [&_[data-slot=number-field-input]]:px-3"
          />
        </BaseField.Root>
      );
    };

    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: it only listens to what happens in its fields
      <div
        ref={ref}
        data-slot="range-filter-fields"
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-x-2 gap-y-1.5",
          className,
        )}
        {...props}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          const hasLeft = !event.currentTarget.contains(event.relatedTarget);
          settle("input-blur", event.nativeEvent, hasLeft);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (drafts.current.some((one) => one !== undefined)) commitOnEnter(event);
        }}
      >
        {field(0)}
        <span
          aria-hidden="true"
          data-slot="range-filter-dash"
          className={cn("flex items-center text-muted-foreground", fieldHeight[size])}
        >
          –
        </span>
        {field(1)}
        {wrong && (
          <p
            id={messageId}
            role="alert"
            data-slot="range-filter-message"
            className="col-span-full text-destructive text-sm wrap-break-word forced-colors:font-semibold"
          >
            {labels.crossed}
          </p>
        )}
      </div>
    );
  },
);

/** Gives the slider the words of its open ends: its thumbs say them, and so does its bubble. */
function OpenEnds({ from, to }: { from: string; to: string }): ReactElement {
  const slider = useContext(SliderContext);
  const { min = 0, max = 0, addMark } = slider ?? {};
  useIsomorphicLayoutEffect(() => {
    const removals = [
      addMark?.({ value: min, text: from, snap: false }),
      addMark?.({ value: max, text: to, snap: false }),
    ];
    return () => {
      for (const remove of removals) remove?.();
    };
  }, [addMark, min, max, from, to]);
  return <span hidden data-slider-row="ends" />;
}

export interface RangeFilterSliderOwnProps {
  /** What stands in the Slider: `SliderMarks`, say. Default: a `SliderBubble` that shows while a thumb moves. */
  children?: ReactNode | undefined;
}

export type RangeFilterSliderProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  RangeFilterSliderOwnProps;

/**
 * A slider with two thumbs. A thumb at the slider's end is an open end, so that nothing above it is
 * left out. With equal limits it is disabled and says that there is nothing to choose.
 */
export const RangeFilterSlider = forwardRef<HTMLDivElement, RangeFilterSliderProps>(
  function RangeFilterSlider({ className, children = <SliderBubble />, ...props }, ref) {
    const filter = useRangeFilter("RangeFilterSlider");
    const { value, shown, min, max, labels, format, locale: localeProp } = filter;
    const noteId = useId();
    const hydrated = useHydrated();
    const locale = useFormatLocale(localeProp);
    const formatted = (one: number) => new Intl.NumberFormat(locale, format).format(one);
    const isEqual = min === max;
    const ends = {
      from: labels.open(formatted(min), "from"),
      to: labels.open(formatted(max), "to"),
    };
    const shared = {
      size: filter.size,
      format,
      locale: localeProp,
      thumbLabels: [labels.lowest, labels.highest],
    };
    return (
      <BaseField.Root
        ref={ref}
        data-slot="range-filter-slider"
        invalid={filter.invalid}
        className={cn("relative flex flex-col gap-1", className)}
        {...props}
      >
        {isEqual ? (
          // A slider without a length can't be drawn, so it gets one that nobody can use.
          <Slider
            {...shared}
            disabled
            value={[min, min + 1]}
            min={min}
            max={min + 1}
            aria-describedby={noteId}
            getAriaValueText={() => formatted(min)}
          />
        ) : (
          <Slider
            {...shared}
            value={shown}
            min={min}
            max={max}
            step={filter.step}
            largeStep={filter.largeStep}
            scale={filter.scale}
            // The slider learns the words of its marks from the script. Until then Base UI would say its own, in English.
            getAriaValueText={
              hydrated
                ? undefined
                : (text, one) => (one === min ? ends.from : one === max ? ends.to : text)
            }
            onValueChange={(next, details) => {
              const limits = [min, max];
              // A thumb that didn't move keeps its value, which may lie outside the slider.
              const chosen = (isCrossed(value) ? [value[1], value[0]] : value).map((one, end) => {
                if (next[end] === shown[end]) return one;
                return next[end] === limits[end] ? null : next[end];
              });
              if (!filter.change(chosen as Ends, details)) details.cancel();
            }}
            onValueCommitted={(_, details) => filter.commit(details)}
          >
            {children}
            <OpenEnds {...ends} />
          </Slider>
        )}
        {isEqual && (
          <p id={noteId} data-slot="range-filter-note" className="text-muted-foreground text-sm">
            {labels.equal(formatted(min))}
          </p>
        )}
      </BaseField.Root>
    );
  },
);

const histogramInset = { sm: "px-2", md: "px-2.5", lg: "px-3" };

export interface RangeFilterHistogramOwnProps {
  /**
   * How many results lie where: one number for each of any number of equal parts of the slider, from
   * `min` to `max`. The last one may hold everything above `max` too.
   */
  counts: readonly number[];
}

export type RangeFilterHistogramProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  RangeFilterHistogramOwnProps;

/** Bars that stand on the slider's track. Those outside the range are pale. Put it right before RangeFilterSlider. */
export const RangeFilterHistogram = forwardRef<HTMLDivElement, RangeFilterHistogramProps>(
  function RangeFilterHistogram({ counts, className, style, ...props }, forwardedRef) {
    const filter = useRangeFilter("RangeFilterHistogram");
    const { value, shown, min, max, step, largeStep, scale, labels } = filter;
    const own = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(forwardedRef, own);
    const { announce, region } = useAnnounce({ delay: 1000 });

    const math = sliderMath({ min, max, step, largeStep, scale, stops: [] });
    const [from, to] =
      min === max
        ? [0, 1]
        : [
            value[0] === null ? 0 : math.position(shown[0]),
            value[1] === null ? 1 : math.position(shown[1]),
          ];
    const highest = Math.max(...counts, 0);
    const total = counts.reduce((sum, one) => sum + one, 0);
    let inside = 0;
    let isExact = true;
    counts.forEach((one, index) => {
      const start = Math.max(from * counts.length, index);
      const share = Math.max(Math.min(to * counts.length, index + 1) - start, 0);
      inside += one * share;
      // A position has five digits, so a bar's edge is never met quite.
      if (one > 0 && share > 0.001 && share < 0.999) isExact = false;
    });
    const summary =
      total === 0
        ? labels.empty
        : labels.summary({
            inside: Math.round(inside),
            total,
            from: filter.textOf(0),
            to: filter.textOf(1),
            isExact,
          });

    const said = useRef(summary);
    useEffect(() => {
      if (said.current === summary) return;
      said.current = summary;
      const root = own.current?.closest("[data-slot=range-filter]");
      // Only to who is at it: another filter changes these counts as well.
      if (root?.contains(root.ownerDocument.activeElement)) announce(summary);
    }, [summary, announce]);

    const bars = (tone: string) =>
      counts.map((one, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its place
          key={index}
          data-slot="range-filter-bar"
          style={{ height: one > 0 ? `${Number(((one / highest) * 100).toFixed(2))}%` : 0 }}
          className={cn(
            "min-w-0 flex-1 rounded-t-[1px] transition-[height] duration-300 ease-out motion-reduce:transition-none",
            // One huge bar doesn't make the others disappear.
            one > 0 && "min-h-0.5",
            tone,
          )}
        />
      ));

    return (
      <div
        ref={ref}
        data-slot="range-filter-histogram"
        className={cn(
          "h-(--glowyx-range-filter-height,--spacing(12)) select-none",
          histogramInset[filter.size],
          // Down to the track: over the gap between the parts, and the slider's own room for fingers.
          "has-[+[data-slot=range-filter-slider]]:-mb-5",
          className,
        )}
        style={{ "--range-from": from, "--range-to": to, ...style } as CSSProperties}
        {...props}
      >
        {total > 0 ? (
          <div
            aria-hidden="true"
            data-slot="range-filter-plot"
            className="relative h-full [print-color-adjust:exact] in-data-disabled:opacity-50"
          >
            <div data-slot="range-filter-bars" className="flex h-full items-end gap-px">
              {bars(
                "bg-[color-mix(in_oklab,var(--input)_40%,var(--background))] forced-colors:bg-[GrayText]",
              )}
            </div>
            {/* The same bars again, cut at the edges of the range: so the cut follows the thumbs exactly. */}
            <div
              data-slot="range-filter-bars-inside"
              className={cn(
                "absolute inset-0 flex items-end gap-px",
                "[clip-path:inset(0_calc((1-var(--range-to))*100%)_0_calc(var(--range-from)*100%))]",
                "rtl:[clip-path:inset(0_calc(var(--range-from)*100%)_0_calc((1-var(--range-to))*100%))]",
              )}
            >
              {bars(
                "bg-[var(--glowyx-range-filter-fill,color-mix(in_oklab,var(--chart-1)_60%,var(--background)))] forced-colors:bg-[Highlight]",
              )}
            </div>
          </div>
        ) : (
          <p
            aria-hidden="true"
            data-slot="range-filter-empty"
            className="flex h-full items-center justify-center text-muted-foreground text-xs/4"
          >
            {labels.empty}
          </p>
        )}
        <span data-slot="range-filter-summary" className="sr-only" suppressHydrationWarning>
          {summary}
        </span>
        {region}
      </div>
    );
  },
);
