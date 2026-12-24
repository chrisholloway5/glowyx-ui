"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { DateSegment, DateSegmentLiteral, useDateSegments } from "../../hooks/use-date-segments.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { DateFieldDisabledContext } from "../../lib/date-field-context.js";
import {
  type DateFieldPart,
  dateFieldOrder,
  formatDate,
  type HourCycle,
} from "../../lib/date-format.js";
import {
  countRange,
  countText,
  hasTakenDay,
  rangeLength,
  readDateRange,
  type WholeRange,
} from "../../lib/date-range-text.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import { type DateRange, matchesDate } from "../../lib/date-utils.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { localTimeZone, toWallTime } from "../../lib/time-zone.js";

/** One of the two dates. */
export type DateRangeSide = "start" | "end";

/** Why a range can't be used. The first five are about one of its dates, the others about both. */
export type DateRangeFieldProblem =
  | DateSegmentProblem
  | "unavailable"
  | "missing"
  | "reversed"
  | "too-short"
  | "too-long"
  | "crossed";

export interface DateRangeFieldLabels
  extends Pick<DateLabels, "startDate" | "endDate" | "clear" | "empty"> {
  /** Default "Enter the month and the year of the end date too." */
  incomplete: (missing: readonly DateFieldPart[], side: DateRangeSide) => string;
  /** Default "The month of the end date doesn't have that many days." */
  impossible: (side: DateRangeSide) => string;
  /** Default "Enter a start date of 1 January 2026 or later." The date is written already. */
  tooEarly: (min: string, side: DateRangeSide) => string;
  /** Default "Enter an end date of 31 December 2026 or earlier." */
  tooLate: (max: string, side: DateRangeSide) => string;
  /** Default "The start date isn't available." */
  unavailable: (side: DateRangeSide) => string;
  /** One date without the other. Default "Enter the end date too." */
  missing: (side: DateRangeSide) => string;
  /** Default "The end is before the start." */
  reversed: string;
  /** Default "Choose at least 3 days." The days are written already. */
  tooShort: (days: string) => string;
  /** Default "Choose at most 14 days." */
  tooLong: (days: string) => string;
  /** Default "Some of the days between these dates aren't available." */
  crossed: string;
}

const partNames: Record<DateFieldPart, string> = {
  year: "the year",
  month: "the month",
  day: "the day",
  hour: "the hour",
  minute: "the minutes",
  second: "the seconds",
  dayPeriod: "AM or PM",
};

const english = {
  incomplete: (missing, side) => {
    const names = missing.map((part) => partNames[part]);
    const last = names.pop();
    return `Enter ${names.length > 0 ? `${names.join(", ")} and ` : ""}${last} of the ${side} date too.`;
  },
  impossible: (side) => `The month of the ${side} date doesn't have that many days.`,
  tooEarly: (min, side) =>
    `Enter ${side === "end" ? "an end" : "a start"} date of ${min} or later.`,
  tooLate: (max, side) =>
    `Enter ${side === "end" ? "an end" : "a start"} date of ${max} or earlier.`,
  unavailable: (side) => `The ${side} date isn't available.`,
  missing: (side) => `Enter the ${side} date too.`,
  reversed: "The end is before the start.",
  tooShort: (days) => `Choose at least ${days}.`,
  tooLong: (days) => `Choose at most ${days}.`,
  crossed: "Some of the days between these dates aren't available.",
} satisfies Partial<DateRangeFieldLabels>;

export interface DateRangeFieldOwnProps {
  /** The range, when you keep it yourself: two dates in the form `granularity` asks for. `null` is empty. */
  value?: DateRange | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: DateRange | null | undefined;
  /**
   * Called when both dates are whole, and with `null` when the field is emptied or a date loses one of
   * its parts. With `allowOpen` also when only one of them is there.
   */
  onValueChange?: ((value: DateRange | null) => void) | undefined;
  /**
   * What the dates end with: "month" for "2026-12", "day", or "minute" for "2026-12-24T14:30".
   * Default `"day"`.
   */
  granularity?: "month" | "day" | "minute" | undefined;
  /** The first date allowed. An earlier one can be typed and is then wrong. */
  min?: string | null | undefined;
  /** The last date allowed. */
  max?: string | null | undefined;
  /** How many days a range has at least, with both its ends. */
  minDays?: number | undefined;
  /** How many days a range has at most, with both its ends. */
  maxDays?: number | undefined;
  /** Days that can't be taken: a list of days and ranges, or a function. `anchor` is the start when it is asked about the end. */
  isDateDisabled?:
    | ((date: string, context: { anchor: string | null }) => boolean)
    | readonly (string | DateRange)[]
    | undefined;
  /** A range may run over days that can't be taken. Default `false`. */
  acrossDisabled?: boolean | undefined;
  /** One date alone is a range too: "from 1 January". Default `false`. */
  allowOpen?: boolean | undefined;
  /** A date that stays as it is while the other can be changed. */
  locked?: DateRangeSide | undefined;
  /** Writes how long the range is behind it, such as "5 days". Default `false`. */
  showLength?: boolean | undefined;
  /** How many minutes the arrow keys add. Others can still be typed. Default 1. */
  minuteStep?: number | undefined;
  /** The language whose order, digits and names it has. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** A clock with AM and PM, or one to 23. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The names the start and the end are submitted under. */
  names?: readonly [start: string, end: string] | undefined;
  /** The id of a form that isn't around the field. */
  form?: string | undefined;
  /** Refuses an empty field. Default `false`. */
  required?: boolean | undefined;
  /** Takes the field out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** It can be read, focused, copied and submitted but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks the field as wrong, whatever is in it. */
  invalid?: boolean | undefined;
  /** The height and the text, as Input's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Shows a button that empties the field. Default `false`. */
  clearable?: boolean | undefined;
  /** In front of the dates, such as an icon. */
  prefix?: ReactNode | undefined;
  /** Behind the dates, such as a button. */
  suffix?: ReactNode | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof DateRangeFieldLabels]?: DateRangeFieldLabels[Name] | undefined }
    | undefined;
  /**
   * Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.
   * `side` is the date to mend, and `null` when it is about both.
   */
  onInvalid?: ((reason: DateRangeFieldProblem, side: DateRangeSide | null) => void) | undefined;
  /** The first part, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** Puts the focus in the first part when the field appears. */
  autoFocus?: boolean | undefined;
}

export type DateRangeFieldProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | keyof DateRangeFieldOwnProps
> &
  DateRangeFieldOwnProps;

const sides = ["start", "end"] as const;

const ends = (range: DateRange | null | undefined): DateRange => ({
  start: range?.start || null,
  end: range?.end || null,
});

const keyOf = ({ start, end }: DateRange) => `${start ?? ""}/${end ?? ""}`;

// As Date Field's: with two dates the parts may need a second line.
const heights: Record<FieldSize, string> = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) gap-1.5",
  md: "min-h-(--glowyx-control-md,--spacing(10)) gap-2 py-[min(--spacing(1),(var(--glowyx-control-md,--spacing(10))_-_2px_-_--spacing(7))/2)]",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) gap-2 py-[min(--spacing(1),(var(--glowyx-control-lg,--spacing(11))_-_2px_-_--spacing(8))/2)]",
};

const partClasses = [
  "h-6 min-w-6 items-center rounded-sm px-1",
  "data-empty:not-focus-within:text-muted-foreground",
  "data-[type=dayPeriod]:text-[0.9em] data-[type=dayPeriod]:not-focus-within:text-muted-foreground",
  "focus-within:bg-primary focus-within:text-primary-foreground",
  // The fill is what says where one types, and forced colours would take it away.
  "forced-colors:focus-within:bg-[Highlight] forced-colors:focus-within:text-[HighlightText] forced-colors:focus-within:forced-color-adjust-none",
];

const slotClasses =
  "flex shrink-0 items-center text-muted-foreground empty:hidden [&_svg]:size-4 [&_svg]:shrink-0";

const clearClasses = [
  "-me-1 inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

interface Problem {
  reason: DateRangeFieldProblem;
  side: DateRangeSide | null;
  text: string;
}

/**
 * Two dates in one frame, typed part by part: a stay, a report, a campaign. `aria-label`, every other
 * prop and `ref` go to the frame, which is a group. To focus the field from code, use `inputRef`.
 */
export const DateRangeField = forwardRef<HTMLDivElement, DateRangeFieldProps>(
  function DateRangeField(
    {
      value: ownValue,
      defaultValue,
      onValueChange,
      granularity = "day",
      min,
      max,
      minDays,
      maxDays,
      isDateDisabled,
      acrossDisabled = false,
      allowOpen = false,
      locked,
      showLength = false,
      minuteStep,
      locale: ownLocale,
      hourCycle: ownHourCycle,
      names,
      form,
      required = false,
      disabled,
      readOnly = false,
      invalid,
      size = "md",
      variant,
      clearable = false,
      prefix,
      suffix,
      labels,
      onInvalid,
      inputRef,
      autoFocus,
      className,
      "aria-describedby": describedBy,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
    const settings = useDateSettings({
      locale: ownLocale,
      hourCycle: ownHourCycle,
      labels: {
        startDate: labels?.startDate,
        endDate: labels?.endDate,
        clear: labels?.clear,
        empty: labels?.empty,
      },
    });
    const { locale, hourCycle } = settings;
    const say = <Name extends keyof typeof english>(name: Name) =>
      (labels?.[name] ?? english[name]) as DateRangeFieldLabels[Name];
    const tokens = dateFieldOrder(locale, granularity, { hourCycle });
    const first = tokens.find(({ type }) => type !== "literal")?.type;
    // biome-ignore lint/correctness/useExhaustiveDependencies: another language can bring another first part
    useImperativeHandle(
      inputRef,
      () => root.current?.querySelector("[data-date-segment]") as HTMLInputElement,
      // eslint-disable-next-line -- what it depends on is chosen on purpose
      [first],
    );
    const inherited = useContext(FieldVariantContext);

    /** What the two dates last said, and what the owner knows of it. */
    const hold = (range: DateRange | null | undefined, resets: number) => {
      const both = ends(range);
      return { both, known: keyOf(both), resets };
    };
    const [state, setState] = useState(() => hold(ownValue ?? defaultValue, 0));
    let held = state;
    // As each of the dates does: a range that comes back as it was leaves what is half typed alone.
    if (ownValue !== undefined && keyOf(ends(ownValue)) !== state.known) {
      held = hold(ownValue, state.resets);
      setState(held);
    }
    // Two dates that change at once, such as a pasted range, are told as one change.
    const live = useRef(held);
    const isQuiet = useRef(false);
    useIsomorphicLayoutEffect(() => {
      live.current = held;
    });

    const tell = () => {
      const { both, resets, known } = live.current;
      const isWhole = both.start !== null && both.end !== null;
      const range = isWhole || (allowOpen && (both.start ?? both.end) !== null) ? both : null;
      live.current = { both, resets, known: keyOf(ends(range)) };
      setState(live.current);
      if (live.current.known !== known) onValueChange?.(range);
    };
    const hear = (side: DateRangeSide) => (value: string | null) => {
      live.current = { ...live.current, both: { ...live.current.both, [side]: value } };
      if (!isQuiet.current) tell();
    };
    const setBoth = (next: Partial<DateRange>) => {
      isQuiet.current = true;
      if (next.start !== undefined) start.setValue(next.start);
      if (next.end !== undefined) end.setValue(next.end);
      isQuiet.current = false;
      tell();
    };

    const isTaken = (date: string, anchor: string | null) =>
      typeof isDateDisabled === "function"
        ? isDateDisabled(date, { anchor })
        : matchesDate(date, isDateDisabled);
    const dayOf = (value: string) => value.slice(0, 10);
    const optionsFor = (side: DateRangeSide) => ({
      parts: tokens,
      value: held.both[side],
      onValueChange: hear(side),
      // A date that nobody can change is right as it is: a campaign that has begun began in the past.
      ...(locked !== side && {
        min,
        max,
        check: (value: string) => {
          const anchor = side === "end" && held.both.start ? dayOf(held.both.start) : null;
          return isTaken(dayOf(value), anchor) ? ("unavailable" as const) : undefined;
        },
      }),
      step: minuteStep,
      // The other date is nearer than today to what is meant.
      startAt: held.both[side === "start" ? "end" : "start"],
      locale,
      timeZone: settings.timeZone,
      readOnly: readOnly || locked === side,
      resets: held.resets,
    });
    const start = useDateSegments<"unavailable">(optionsFor("start"));
    const end = useDateSegments<"unavailable">(optionsFor("end"));
    const fields = { start, end };

    const range: WholeRange | null =
      start.value && end.value ? { start: start.value, end: end.value } : null;

    const problemOf = (): Problem | null => {
      for (const side of sides) {
        const { problem: reason, missing } = fields[side];
        if (!reason) continue;
        const limit = (reason === "too-early" ? min : max) ?? "";
        const written = /^too/.test(reason)
          ? formatDate(granularity === "month" ? limit.slice(0, 7) : limit, {
              locale,
              hourCycle,
              dateStyle: "long",
              ...(granularity === "minute" && { timeStyle: "short" }),
            })
          : "";
        const text = {
          incomplete: () => say("incomplete")(missing, side),
          impossible: () => say("impossible")(side),
          "too-early": () => say("tooEarly")(written, side),
          "too-late": () => say("tooLate")(written, side),
          unavailable: () => say("unavailable")(side),
        }[reason]();
        return { reason, side, text };
      }
      if (!range) {
        const side = start.isEmpty ? "start" : "end";
        if (start.isEmpty === end.isEmpty || allowOpen) return null;
        return { reason: "missing", side, text: say("missing")(side) };
      }
      const both = (reason: DateRangeFieldProblem, text: string): Problem => ({
        reason,
        side: null,
        text,
      });
      if (range.end < range.start) return both("reversed", say("reversed"));
      const count = countRange(range);
      const days = (days: number) => countText(days, "day", locale);
      if (granularity !== "month" && minDays && count < minDays)
        return both("too-short", say("tooShort")(days(minDays)));
      if (granularity !== "month" && maxDays && count > maxDays)
        return both("too-long", say("tooLong")(days(maxDays)));
      const taken =
        typeof isDateDisabled === "function"
          ? (date: string) => isTaken(date, null)
          : isDateDisabled;
      if (taken && !acrossDisabled && hasTakenDay(range, taken))
        return both("crossed", say("crossed"));
      return null;
    };
    const problem = problemOf();

    // Marked once the focus has left the frame. When it is put right, the next mistake waits again.
    const [isMarked, setIsMarked] = useState(false);
    if (isMarked && !problem) setIsMarked(false);

    const focusRef = {
      /** The part to mend first, or where one goes on when the label is clicked. */
      get current(): HTMLElement | null {
        const open = sides.filter((side) => side !== locked);
        const side =
          problem?.side ??
          (problem ? open.at(-1) : open.find((side) => !fields[side].value)) ??
          open[0];
        const parts = Array.from(
          root.current?.querySelectorAll<HTMLInputElement>(
            `[data-side=${side}] [data-date-segment]`,
          ) ?? [],
        );
        return parts.find((part) => part.value === "") ?? parts[0] ?? null;
      },
    };
    const group = useFieldGroup({
      name: names,
      form,
      value: [start.value, end.value],
      // One date without the other is no empty field: a Field would keep the sentence about it back until
      // the form is sent.
      required: required && (allowOpen || problem) ? "any" : required,
      disabled,
      readOnly,
      invalid: invalid || isMarked,
      message: problem?.text,
      focusRef,
    });
    // The group hears of a reset, and both dates have to start again with it.
    if (group.resets !== held.resets) setState(hold(ownValue ?? defaultValue, group.resets));

    const { departures } = group.inputProps;
    const settle = useStableCallback(() => {
      if (!problem || readOnly || group.disabled) return;
      // In a Field the mark comes with its sentence, when the Field checks. Without one nobody else
      // would say that something is wrong.
      if (!root.current?.closest("[data-slot=field]")) setIsMarked(true);
      onInvalid?.(problem.reason, problem.side);
    });
    useEffect(() => {
      const frame = root.current;
      if (departures === 0 || !frame) return;
      // Somebody who looks something up in another window comes back to what they were typing.
      const { activeElement } = frame.getRootNode() as Document | ShadowRoot;
      if (!frame.contains(activeElement)) settle();
    }, [departures, settle]);

    const onPasteCapture = (event: ClipboardEvent<HTMLDivElement>) => {
      if (readOnly || group.disabled || !(event.target as Element).matches("input")) return;
      const pasted = readDateRange(event.clipboardData.getData("text/plain"), {
        tokens,
        locale,
        now: toWallTime(Date.now(), settings.timeZone ?? localTimeZone(), { seconds: true }),
      });
      if (!pasted) return;
      event.preventDefault();
      event.stopPropagation();
      setBoth({ ...pasted, ...(locked && { [locked]: undefined }) });
      fields[locked === "end" ? "start" : "end"].focus();
    };

    const id = useId();
    const lengthId = `${id}length`;
    const length = showLength && range && range.end >= range.start && rangeLength(range, locale);
    const described =
      [group.rootProps["aria-describedby"], describedBy, length && lengthId]
        .filter(Boolean)
        .join(" ") || undefined;
    const isWrong = (side: DateRangeSide) =>
      group.invalid && (!problem?.side || problem.side === side) && !(problem && locked === side);
    const canClear = sides.some((side) => side !== locked && !fields[side].isEmpty);

    return (
      <div
        {...mergeProps<"div">(
          group.rootProps,
          {
            // One group of parts, so that the arrow keys go from one date to the other.
            ...start.groupProps,
            onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
              const pressed = sides.find((side) =>
                (event.target as Element).closest(`[data-side=${side}]`),
              );
              const isEndNext = locked === "start" || (start.value !== null && locked !== "end");
              fields[pressed ?? (isEndNext ? "end" : "start")].groupProps.onMouseDown(event);
            },
            onKeyDown: ({ key, target, nativeEvent }: KeyboardEvent<HTMLDivElement>) => {
              if (
                key === "Enter" &&
                !nativeEvent.isComposing &&
                (target as Element).matches("input")
              )
                settle();
            },
            onPasteCapture,
          },
          props as ComponentPropsWithoutRef<"div">,
        )}
        ref={root}
        data-slot="date-range-field"
        data-size={size}
        aria-describedby={described}
        className={cn(
          fieldClasses.box,
          fieldClasses.frameStates,
          "relative flex cursor-text items-center",
          fieldClasses.padding[size],
          fieldClasses.text[size],
          heights[size],
          fieldVariants[variant ?? inherited],
          className,
        )}
      >
        {prefix != null && (
          <span data-slot="date-range-field-prefix" className={slotClasses}>
            {prefix}
          </span>
        )}
        <span
          data-slot="date-range-field-main"
          // Its own padding would put the first part further in than an Input's text.
          className="-ms-1 flex min-w-0 flex-1 flex-wrap items-center gap-x-2"
        >
          <span
            data-slot="date-range-field-start"
            className={cn(
              "flex min-w-0 grow",
              // Where a date has no room beside the length, that goes below, before the date breaks.
              granularity === "minute" ? "basis-48" : "basis-24",
            )}
          >
            <span
              data-slot="date-range-field-dates"
              dir={start.dir}
              className="flex min-w-0 flex-wrap items-center gap-x-1"
            >
              {sides.map((side) => (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset can't stand in a line
                <span
                  key={side}
                  role="group"
                  aria-label={settings.labels[`${side}Date`]}
                  data-slot="date-range-field-date"
                  data-side={side}
                  data-locked={locked === side ? "" : undefined}
                  translate="no"
                  // The dash belongs to the first date, so the second one begins a line of its own.
                  className="inline-flex max-w-full flex-wrap items-center data-locked:text-muted-foreground"
                >
                  {fields[side].runs.map(({ dir, segments }, run) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: runs have nothing but their place
                      key={run}
                      data-slot="date-range-field-run"
                      dir={dir}
                      className="inline-flex max-w-full flex-wrap items-center"
                    >
                      {segments.map((segment, i) =>
                        segment.type === "literal" ? (
                          <DateSegmentLiteral
                            // biome-ignore lint/suspicious/noArrayIndexKey: the same
                            key={i}
                            className="text-muted-foreground"
                          >
                            {segment.text}
                          </DateSegmentLiteral>
                        ) : (
                          <DateSegment
                            key={segment.type}
                            segment={segment}
                            className={cn(
                              partClasses,
                              locked === side &&
                                "focus-within:bg-muted focus-within:text-foreground",
                            )}
                            {...group.partProps}
                            readOnly={readOnly || locked === side}
                            aria-required={
                              (required && (!allowOpen || !(start.value ?? end.value))) || undefined
                            }
                            aria-invalid={isWrong(side) || undefined}
                            aria-describedby={
                              side === "start" && segment.type === first ? described : undefined
                            }
                            autoFocus={
                              side === "start" && segment.type === first ? autoFocus : undefined
                            }
                          />
                        ),
                      )}
                    </span>
                  ))}
                  {side === "start" && (
                    <span
                      aria-hidden="true"
                      data-slot="date-range-field-dash"
                      className="ps-1 text-muted-foreground"
                    >
                      –
                    </span>
                  )}
                </span>
              ))}
            </span>
          </span>
          {length && (
            <span
              id={lengthId}
              dir={start.dir}
              data-slot="date-range-field-length"
              className="shrink-0 whitespace-nowrap ps-1 text-muted-foreground tabular-nums"
            >
              {length}
            </span>
          )}
        </span>
        {clearable && canClear && !readOnly && !group.disabled && (
          <button
            type="button"
            data-slot="date-range-field-clear"
            aria-label={settings.labels.clear}
            className={cn(clearClasses)}
            // The focus stays where it is until then: half a date that goes away needs no complaint.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setBoth({ start: null, end: null, ...(locked && { [locked]: undefined }) });
              root.current
                ?.querySelector<HTMLElement>("[data-side]:not([data-locked]) [data-date-segment]")
                ?.focus();
            }}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
        {suffix != null && (
          <span data-slot="date-range-field-suffix" className={slotClasses}>
            <DateFieldDisabledContext.Provider value={group.disabled}>
              {suffix}
            </DateFieldDisabledContext.Provider>
          </span>
        )}
        <FieldGroupInput {...group.inputProps} />
      </div>
    );
  },
);
