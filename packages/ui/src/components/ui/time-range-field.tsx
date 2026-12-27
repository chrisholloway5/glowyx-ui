"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { ChevronDownIcon, XIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  cloneElement,
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { DateSegment, DateSegmentLiteral, useDateSegments } from "../../hooks/use-date-segments.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type DateFieldPart,
  dateFieldOrder,
  formatTimeOfDay,
  type HourCycle,
} from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import type { PlainTime } from "../../lib/date-utils.js";
import { formatDuration } from "../../lib/duration-format.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { type LateParts, useLateParts } from "../../lib/late-parts.js";
import {
  guessEnd,
  guessStart,
  lastEnd,
  movedEnd,
  readTimeRange,
  timeRangeLength,
  type WholeTimes,
} from "../../lib/time-range-text.js";
import { incompleteText } from "./date-field-parts.js";
import type { TimePickerProps } from "./time-picker.js";

/** Two times of day, such as `{ start: "09:00", end: "17:30" }`. */
export interface TimeRange {
  start: PlainTime;
  end: PlainTime;
}

/** One of the two times. */
export type TimeRangeSide = "start" | "end";

/** Why a range can't be used. The first three are about one of its times, the others about both. */
export type TimeRangeFieldProblem =
  Exclude<DateSegmentProblem, "impossible"> | "missing" | "reversed" | "too-short" | "too-long";

export interface TimeRangeFieldLabels extends Pick<DateLabels, "clear" | "empty"> {
  /** Names the first time. Default "Start". */
  start: string;
  /** Default "End". */
  end: string;
  /** Behind the length of a night, for screen readers. Default "ends the next day". */
  nextDay: string;
  /** Names the button that opens the times. Default "Choose the start". */
  choose: (side: TimeRangeSide) => string;
  /** Default "Enter the minutes of the end too." */
  incomplete: (missing: readonly DateFieldPart[], side: TimeRangeSide) => string;
  /** Default "The start must be 09:00 or later." The time is written already. */
  tooEarly: (min: string, side: TimeRangeSide) => string;
  /** Default "The end must be 17:00 or earlier." */
  tooLate: (max: string, side: TimeRangeSide) => string;
  /** For limits with the night between them. Default "The start must be from 22:00 to 06:00." */
  outside: (min: string, max: string, side: TimeRangeSide) => string;
  /** One time without the other. Default "Enter the end too." */
  missing: (side: TimeRangeSide) => string;
  /** Default "The end must be after the start." */
  reversed: string;
  /** Default "Choose at least 30 minutes." The length is written already. */
  tooShort: (length: string) => string;
  /** Default "Choose at most 8 hours." */
  tooLong: (length: string) => string;
}

const english = {
  start: "Start",
  end: "End",
  nextDay: "ends the next day",
  choose: (side) => `Choose the ${side}`,
  incomplete: (missing, side) => incompleteText(missing).replace(/ too\.$/, ` of the ${side} too.`),
  tooEarly: (min, side) => `The ${side} must be ${min} or later.`,
  tooLate: (max, side) => `The ${side} must be ${max} or earlier.`,
  outside: (min, max, side) => `The ${side} must be from ${min} to ${max}.`,
  missing: (side) => `Enter the ${side} too.`,
  reversed: "The end must be after the start.",
  tooShort: (length) => `Choose at least ${length}.`,
  tooLong: (length) => `Choose at most ${length}.`,
} satisfies Partial<TimeRangeFieldLabels>;

export interface TimeRangeFieldOwnProps {
  /** The range, when you keep it yourself: "09:00" and "17:30", to 24 whatever is shown. `null` is empty. */
  value?: TimeRange | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: TimeRange | null | undefined;
  /**
   * Called when both times are whole, and with `null` when the field is emptied or a time loses one of
   * its parts.
   */
  onValueChange?: ((value: TimeRange | null) => void) | undefined;
  /** The first time allowed. An earlier one can be typed and is then wrong. */
  min?: PlainTime | null | undefined;
  /** The last time allowed. Before `min`, the night is between them. */
  max?: PlainTime | null | undefined;
  /** The shortest length, in minutes. */
  minDuration?: number | undefined;
  /** The longest length, in minutes. */
  maxDuration?: number | undefined;
  /**
   * An end that isn't after the start is on the next day, and marked "+1". Otherwise it is wrong.
   * Default `false`.
   */
  allowOvernight?: boolean | undefined;
  /** Moves the end along when the start of a whole range changes. Default `true`. */
  keepDuration?: boolean | undefined;
  /** Writes how long the range is behind it. Default `false`. */
  showDuration?: boolean | undefined;
  /** Puts a button behind each time that opens a list of them. Default `false`. */
  withList?: boolean | undefined;
  /** The last part shown. Default `"minute"`. */
  granularity?: "hour" | "minute" | "second" | undefined;
  /** How many minutes the arrow keys add. From 5 on, the lists have these steps too. Default 1. */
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
  /** In front of the times, such as an icon. */
  prefix?: ReactNode | undefined;
  /** Behind the times, such as a button. */
  suffix?: ReactNode | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof TimeRangeFieldLabels]?: TimeRangeFieldLabels[Name] | undefined }
    | undefined;
  /**
   * Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.
   * `side` is the time to mend, and `null` when it is about both.
   */
  onInvalid?: ((reason: TimeRangeFieldProblem, side: TimeRangeSide | null) => void) | undefined;
  /** The first part, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** Puts the focus in the first part when the field appears. */
  autoFocus?: boolean | undefined;
}

export type TimeRangeFieldProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | keyof TimeRangeFieldOwnProps
> &
  TimeRangeFieldOwnProps;

const sides = ["start", "end"] as const;

type Ends = { [Side in TimeRangeSide]: PlainTime | null };

const endsOf = (range: TimeRange | null | undefined): Ends => ({
  start: range?.start || null,
  end: range?.end || null,
});
const rangeOf = ({ start, end }: Ends): WholeTimes | null => (start && end ? { start, end } : null);
const keyOf = ({ start, end }: Ends) => `${start ?? ""}/${end ?? ""}`;

// As Time Field's: with two times the parts may need a second line.
const heights: Record<FieldSize, string> = {
  sm: "min-h-8 gap-1.5",
  md: "min-h-10 gap-2 py-1",
  lg: "min-h-11 gap-2 py-1",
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

const buttonClasses = [
  "inline-flex size-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:not-disabled:bg-(--field-hover,var(--muted)) hover:not-disabled:text-foreground data-popup-open:text-foreground",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
];

type ListParts = typeof import("./time-picker.js") & typeof import("./popover.js");
const lists: LateParts<ListParts> = {
  load: async () => {
    const [picker, popover] = await Promise.all([
      import("./time-picker.js"),
      import("./popover.js"),
    ]);
    return { ...picker, ...popover };
  },
};

interface ListProps extends Omit<TimePickerProps, "children"> {
  /** The button that opens it. */
  trigger: ReactElement<HTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>>;
  /** Behind each time stands how long it is from here. */
  durationFrom: PlainTime | undefined;
}

/** The button behind a time. Its list weighs more than the field, and comes after a page that has `withList`. */
function List({ trigger, durationFrom, ...picker }: ListProps) {
  const button = useRef<HTMLButtonElement>(null);
  const { parts, ref, standIn } = useLateParts(lists, button);
  if (!parts) return cloneElement(trigger, { ...standIn, "aria-haspopup": "dialog" });
  const { PopoverTrigger, TimePicker, TimePickerContent, TimePickerList } = parts;
  return (
    <TimePicker {...picker}>
      <PopoverTrigger ref={ref} render={trigger} />
      <TimePickerContent anchor={() => button.current?.closest("[data-side]") ?? null}>
        <TimePickerList durationFrom={durationFrom} />
      </TimePickerContent>
    </TimePicker>
  );
}

interface Problem {
  reason: TimeRangeFieldProblem;
  side: TimeRangeSide | null;
  text: string;
}

/**
 * From and to in one frame: opening hours, a shift, a meeting. `aria-label`, every other prop and `ref`
 * go to the frame, which is a group. To focus the field from code, use `inputRef`.
 */
export const TimeRangeField = forwardRef<HTMLDivElement, TimeRangeFieldProps>(
  function TimeRangeField(
    {
      value: ownValue,
      defaultValue,
      onValueChange,
      min,
      max,
      minDuration,
      maxDuration,
      allowOvernight = false,
      keepDuration = true,
      showDuration = false,
      withList = false,
      granularity = "minute",
      minuteStep = 1,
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
      labels: { clear: labels?.clear, empty: labels?.empty },
    });
    const { locale, hourCycle } = settings;
    const say = <Name extends keyof typeof english>(name: Name) =>
      (labels?.[name] ?? english[name]) as TimeRangeFieldLabels[Name];
    const tokens = dateFieldOrder(locale, granularity, { hourCycle, timeOnly: true });
    const first = tokens.find(({ type }) => type !== "literal")?.type;
    // biome-ignore lint/correctness/useExhaustiveDependencies: another language can bring another first part
    useImperativeHandle(
      inputRef,
      () => root.current?.querySelector("[data-date-segment]") as HTMLInputElement,
      // eslint-disable-next-line -- what it depends on is chosen on purpose
      [first],
    );
    const inherited = useContext(FieldVariantContext);
    const { announce, region } = useAnnounce();

    /** What the two times last said, and what the owner knows of it. */
    const hold = (range: TimeRange | null | undefined, resets: number) => {
      const both = endsOf(range);
      return { both, known: keyOf(both), resets };
    };
    const [state, setState] = useState(() => hold(ownValue ?? defaultValue, 0));
    let held = state;
    // As each of the times does: a range that comes back as it was leaves what is half typed alone.
    if (ownValue !== undefined && keyOf(endsOf(ownValue)) !== state.known) {
      held = hold(ownValue, state.resets);
      setState(held);
    }
    // Two times that change at once, such as an end that moves along, are told as one change.
    const live = useRef(held);
    const isQuiet = useRef(false);
    useIsomorphicLayoutEffect(() => {
      live.current = held;
    });
    /** The range before a part of its start was changed. Each digit moves the end, measured from here. */
    const anchor = useRef<WholeTimes | null>(null);
    const limits = { allowOvernight, min, max, maxDuration };

    const tell = () => {
      const { both, resets, known } = live.current;
      const range = rangeOf(both);
      live.current = { both, resets, known: keyOf(endsOf(range)) };
      setState(live.current);
      if (live.current.known !== known) onValueChange?.(range);
    };
    const quietly = (change: () => void) => {
      isQuiet.current = true;
      change();
      isQuiet.current = false;
    };
    const hear = (side: TimeRangeSide) => (value: PlainTime | null) => {
      live.current = { ...live.current, both: { ...live.current.both, [side]: value } };
      if (isQuiet.current) return;
      const range = anchor.current;
      if (side === "start" && value && range && keepDuration) {
        const next = movedEnd(range, value, limits) ?? range.end;
        if (next !== live.current.both.end) quietly(() => end.setValue(next));
      }
      tell();
    };
    const setBoth = (next: Partial<Ends>) => {
      quietly(() => {
        if (next.start !== undefined) start.setValue(next.start);
        if (next.end !== undefined) end.setValue(next.end);
      });
      anchor.current = rangeOf(live.current.both);
      tell();
    };

    const optionsFor = (side: TimeRangeSide) => ({
      parts: tokens,
      value: held.both[side],
      onValueChange: hear(side),
      min,
      max,
      step: minuteStep,
      // The other time is nearer than now to what is meant.
      startAt: held.both[side === "start" ? "end" : "start"],
      locale,
      readOnly,
      emptyLabel: settings.labels.empty,
      resets: held.resets,
    });
    const start = useDateSegments(optionsFor("start"));
    const end = useDateSegments(optionsFor("end"));
    const fields = { start, end };
    const range = rangeOf({ start: start.value, end: end.value });
    const length = range && timeRangeLength(range, allowOvernight);

    const write = (time: PlainTime | null | undefined) =>
      time ? formatTimeOfDay(time, { locale, hourCycle, seconds: time.length > 5 }) : "";
    const lengthText = (seconds: number, style: "long" | "short") =>
      formatDuration(seconds, {
        units: granularity === "second" ? ["hour", "minute", "second"] : ["hour", "minute"],
        style,
        locale,
      });

    const problemOf = (): Problem | null => {
      for (const side of sides) {
        const { problem, missing } = fields[side];
        if (!problem) continue;
        // A time that is whole is always possible.
        const reason = problem as Exclude<DateSegmentProblem, "impossible">;
        const isNight = min && max && min > max && reason !== "incomplete";
        const text = isNight
          ? say("outside")(write(min), write(max), side)
          : {
              incomplete: () => say("incomplete")(missing, side),
              "too-early": () => say("tooEarly")(write(min), side),
              "too-late": () => say("tooLate")(write(max), side),
            }[reason]();
        return { reason, side, text };
      }
      if (!range) {
        const side = start.isEmpty ? "start" : "end";
        if (start.isEmpty === end.isEmpty) return null;
        return { reason: "missing", side, text: say("missing")(side) };
      }
      const both = (reason: TimeRangeFieldProblem, text: string) => ({ reason, side: null, text });
      if (!length) return both("reversed", say("reversed"));
      const words = (minutes: number) => lengthText(minutes * 60, "long");
      if (minDuration && length.seconds < minDuration * 60)
        return both("too-short", say("tooShort")(words(minDuration)));
      if (maxDuration && length.seconds > maxDuration * 60)
        return both("too-long", say("tooLong")(words(maxDuration)));
      return null;
    };
    const problem = problemOf();

    // Marked once the focus has left the frame. When it is put right, the next mistake waits again.
    const [isMarked, setIsMarked] = useState(false);
    if (isMarked && !problem) setIsMarked(false);

    const focusRef = {
      /** The part to mend first, or where one goes on when the label is clicked. */
      get current(): HTMLElement | null {
        const side =
          problem?.side ??
          (problem ? "end" : (sides.find((side) => !fields[side].value) ?? "start"));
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
      // One time without the other is no empty field: a Field would keep the sentence about it back until
      // the form is sent.
      required: required && problem ? "any" : required,
      disabled,
      readOnly,
      invalid: invalid || isMarked,
      message: problem?.text,
      focusRef,
    });
    // The group hears of a reset, and both times have to start again with it.
    if (group.resets !== held.resets) setState(hold(ownValue ?? defaultValue, group.resets));
    const isOff = group.disabled || readOnly;

    /** "9 to 5" says neither AM nor PM. Where only that is missing, the likely one is filled in. */
    const complete = useStableCallback((left: readonly TimeRangeSide[]) => {
      if (isOff) return;
      const typed = (side: TimeRangeSide) => {
        const { missing, segments } = fields[side];
        if (!left.includes(side) || String(missing) !== "dayPeriod") return null;
        const numbers = (["hour", "minute", "second"] as const).map((part) => {
          const found = segments.find(({ type }) => type === part);
          const number = found && "inputProps" in found && found.inputProps["aria-valuenow"];
          return typeof number === "number" ? String(number).padStart(2, "0") : null;
        });
        return `${numbers[0]}:${numbers[1] ?? "00"}${numbers[2] ? `:${numbers[2]}` : ""}`;
      };
      const [from, to] = [typed("start"), typed("end")];
      const begin = from ? guessStart(from, end.value) : start.value;
      const next: Partial<Ends> = {};
      if (from) next.start = begin;
      if (to && begin) next.end = guessEnd(to, begin);
      if (from || next.end) setBoth(next);
    });
    // The part that was left tells of its last digit only after the next render.
    const [left, setLeft] = useState<readonly TimeRangeSide[]>([]);
    // Before anything else happens: on a phone the click that sends the form comes right behind the blur, and
    // React 18 would draw what an ordinary effect does only after it.
    useIsomorphicLayoutEffect(() => {
      if (left.length > 0) complete(left);
    }, [left, complete]);

    const { departures } = group.inputProps;
    const settle = useStableCallback(() => {
      if (!problem || isOff) return;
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

    const sideOf = (target: EventTarget | null) => {
      const element = target instanceof Element ? target.closest("[data-side]") : null;
      // React brings the events of the lists here too, wherever they stand in the page.
      return element && root.current?.contains(element)
        ? (element.getAttribute("data-side") as TimeRangeSide)
        : undefined;
    };

    const onPasteCapture = (event: ClipboardEvent<HTMLDivElement>) => {
      if (isOff || !(event.target as Element).matches("input")) return;
      const pasted = readTimeRange(event.clipboardData.getData("text/plain"), {
        locale,
        hourCycle,
        seconds: granularity === "second",
      });
      if (!pasted) return;
      event.preventDefault();
      event.stopPropagation();
      setBoth(pasted);
      end.focus();
    };

    const id = useId();
    const lengthId = `${id}length`;
    const nextDay = length?.isNextDay ? say("nextDay") : "";
    const described = length
      ? [showDuration && lengthText(length.seconds, "long"), nextDay].filter(Boolean).join(", ")
      : "";
    const wasDescribed = useRef(described);
    useEffect(() => {
      if (wasDescribed.current === described) return;
      wasDescribed.current = described;
      // Only to whoever is changing it.
      const active = (root.current?.getRootNode() as Document | ShadowRoot | undefined)
        ?.activeElement;
      if (root.current?.contains(active ?? null)) announce(described);
    }, [described, announce]);

    const allDescribed =
      [group.rootProps["aria-describedby"], describedBy, described && lengthId]
        .filter(Boolean)
        .join(" ") || undefined;
    const isWrong = (side: TimeRangeSide) =>
      group.invalid && (!problem?.side || problem.side === side);

    const list = (side: TimeRangeSide) => {
      const from = side === "end" ? start.value?.slice(0, 5) : undefined;
      return (
        <List
          value={fields[side].value}
          onValueChange={(time) => {
            anchor.current = rangeOf(live.current.both);
            fields[side].setValue(time && granularity === "second" ? `${time}:00` : time);
          }}
          min={min}
          max={from ? lastEnd(from, limits) : max}
          step={granularity === "hour" ? 60 : minuteStep >= 5 ? minuteStep : 15}
          isTimeDisabled={(time) => {
            const long = from && timeRangeLength({ start: from, end: time }, allowOvernight);
            return Boolean(long && minDuration && long.seconds < minDuration * 60);
          }}
          locale={locale}
          hourCycle={hourCycle}
          size={size}
          labels={{ choose: say("choose")(side) }}
          durationFrom={from}
          trigger={
            <button
              type="button"
              data-slot="time-range-field-opener"
              aria-label={say("choose")(side)}
              disabled={isOff}
              className={cn(buttonClasses)}
            >
              <ChevronDownIcon aria-hidden="true" />
            </button>
          }
        />
      );
    };

    return (
      <div
        {...mergeProps<"div">(
          group.rootProps,
          // eslint-disable-next-line -- only the events read them, and mergeProps hands these on
          {
            // One group of parts, so that the arrow keys go from one time to the other.
            ...start.groupProps,
            onMouseDown: (event: MouseEvent<HTMLDivElement>) => {
              const next = sideOf(event.target) ?? (start.value === null ? "start" : "end");
              fields[next].groupProps.onMouseDown(event);
            },
            onFocus: ({ target }: FocusEvent<HTMLDivElement>) => {
              if (sideOf(target) === "start") anchor.current = rangeOf(live.current.both);
            },
            onBlur: ({ target, relatedTarget }: FocusEvent<HTMLDivElement>) => {
              // Somebody who only looks at another window isn't through yet.
              const { activeElement } = target.getRootNode() as Document | ShadowRoot;
              const side = activeElement === target ? undefined : sideOf(target);
              const next = sideOf(relatedTarget);
              if (side && side !== next) setLeft(sides.filter((each) => each !== next));
            },
            onKeyDown: ({ key, target, nativeEvent }: KeyboardEvent<HTMLDivElement>) => {
              if (key !== "Enter" || nativeEvent.isComposing || !sideOf(target)) return;
              if (!(target as Element).matches("input")) return;
              // The form is sent by this very key, with what it says when the key is through.
              flushSync(() => complete(sides));
              settle();
            },
            onPasteCapture,
          },
          props as ComponentPropsWithoutRef<"div">,
        )}
        ref={root}
        data-slot="time-range-field"
        data-size={size}
        aria-describedby={allDescribed}
        // The length in it is text, which no input would mark as out of use.
        aria-disabled={group.disabled || undefined}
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
          <span data-slot="time-range-field-prefix" className={slotClasses}>
            {prefix}
          </span>
        )}
        <span
          data-slot="time-range-field-main"
          // Its own padding would put the first part further in than an Input's text.
          className="-ms-1 flex min-w-0 flex-1 flex-wrap items-center gap-x-2"
        >
          <span
            data-slot="time-range-field-times"
            dir={start.dir}
            // Where the times have no room beside the length, that goes below.
            className="flex min-w-0 grow flex-wrap items-center gap-x-1"
          >
            {sides.map((side) => (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset can't stand in a line
              <span
                key={side}
                role="group"
                aria-label={say(side)}
                data-slot="time-range-field-time"
                data-side={side}
                translate="no"
                // The dash belongs to the first time, so the second one begins a line of its own.
                className="inline-flex max-w-full flex-wrap items-center"
              >
                {fields[side].runs.map(({ dir, segments }, run) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: runs have nothing but their place
                    key={run}
                    data-slot="time-range-field-run"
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
                          className={cn(partClasses)}
                          {...group.partProps}
                          aria-required={required || undefined}
                          aria-invalid={isWrong(side) || undefined}
                          aria-describedby={
                            side === "start" && segment.type === first ? allDescribed : undefined
                          }
                          autoFocus={
                            side === "start" && segment.type === first ? autoFocus : undefined
                          }
                        />
                      ),
                    )}
                  </span>
                ))}
                {side === "end" && nextDay && (
                  <span
                    aria-hidden="true"
                    data-slot="time-range-field-next-day"
                    className="-translate-y-1 rounded-sm bg-muted px-1 font-medium text-[0.6875rem]/4 text-muted-foreground tabular-nums forced-colors:border"
                    suppressHydrationWarning
                  >
                    {new Intl.NumberFormat(locale, { signDisplay: "always" }).format(1)}
                  </span>
                )}
                {withList && list(side)}
                {side === "start" && (
                  <span
                    aria-hidden="true"
                    data-slot="time-range-field-dash"
                    className="ps-1 text-muted-foreground"
                  >
                    –
                  </span>
                )}
              </span>
            ))}
          </span>
          {showDuration && length && (
            <span
              aria-hidden="true"
              dir={start.dir}
              data-slot="time-range-field-length"
              className="shrink-0 whitespace-nowrap ps-1 text-[0.875em] text-muted-foreground tabular-nums"
              suppressHydrationWarning
            >
              {lengthText(length.seconds, "short")}
            </span>
          )}
        </span>
        {described && (
          <span
            id={lengthId}
            data-slot="time-range-field-description"
            className="sr-only"
            suppressHydrationWarning
          >
            {described}
          </span>
        )}
        {clearable && !(start.isEmpty && end.isEmpty) && !isOff && (
          <button
            type="button"
            data-slot="time-range-field-clear"
            aria-label={settings.labels.clear}
            className={cn("-me-1", buttonClasses)}
            // The focus stays where it is until then: half a time that goes away needs no complaint.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setBoth({ start: null, end: null });
              root.current?.querySelector<HTMLElement>("[data-date-segment]")?.focus();
            }}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
        {suffix != null && (
          <span data-slot="time-range-field-suffix" className={slotClasses}>
            {suffix}
          </span>
        )}
        <FieldGroupInput {...group.inputProps} />
        {region}
      </div>
    );
  },
);
