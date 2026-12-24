"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import {
  type DateFieldPart,
  dateFieldOrder,
  type FormatDateOptions,
  formatDate,
  formatTimeOfDay,
} from "../../lib/date-format.js";
import type { DateSegmentProblem } from "../../lib/date-segments.js";
import {
  type DateTimeProblem,
  type DateTimeRules,
  freeTimesOn,
  isDateTime,
  isSameDateTime,
  problemOf,
  timeFor,
  valueAt,
  valueNow,
  valuesAt,
  wallLimit,
  wallOf,
} from "../../lib/date-time-picker-value.js";
import {
  clampDate,
  type DateMatcher,
  isPlainDate,
  matchesDate,
  type PlainDate,
  type PlainTime,
} from "../../lib/date-utils.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type TimeZoneId, timeZoneLabel, toWallTime } from "../../lib/time-zone.js";
import { Button } from "./button.js";
import { Calendar } from "./calendar.js";
import { incompleteText } from "./date-field-parts.js";
import {
  DatePopup,
  DatePopupContent,
  DatePopupTrigger,
  openFrameClasses,
  useDatePopup,
  useDatePopupFrame,
} from "./date-picker-parts.js";
import { DateTimeFrame } from "./date-time-picker-parts.js";
import type { FieldTriggerOwnProps, FieldTriggerProps } from "./field-trigger.js";
import type { PopoverContentProps, PopoverProps } from "./popover.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import { TimePicker, TimePickerColumns, TimePickerList } from "./time-picker.js";
import { TimeZoneSelect } from "./time-zone-select.js";

/** Why what is typed can't be used. */
export type DateTimePickerProblem = DateSegmentProblem | "unavailable";

export interface DateTimePickerLabels extends DateLabels {
  /** The name of the popup, and of the button that opens it. Default "Choose date and time". */
  choose: string;
  /** The same button with a value. Default "Change date and time, 24 December 2026 at 14:30". */
  change: (dateTime: string) => string;
  /** The name of the times. Default "Times on 24 December 2026", and "Times" while there is no day. */
  times: (date: string | null) => string;
  /** Stands in place of the times where the limits leave none. Default "No times available." */
  noTimes: string;
  /** The button that takes the present time. Default "Now". */
  now: string;
  /** The button that closes the popup. Default "Done". */
  done: string;
  /** The name of the select for the zone. Default "Time zone". */
  timeZone: string;
  /** Default "02:30 comes twice on this day, as the clocks go back." */
  twice: (time: string) => string;
  /** One of those two. Default "02:30 (GMT+2)". */
  timeInZone: (time: string, zone: string) => string;
  /** Default "02:30 doesn't exist on this day, as the clocks go forward. It is 03:30 now." */
  moved: (time: string, to: string) => string;
  /** What is wrong with a half-filled field. Default "Enter the month and the year too." */
  incomplete: (missing: readonly DateFieldPart[]) => string;
  /** Default "This month doesn't have that many days." */
  impossible: string;
  /** Default "Enter 24 December 2026 at 14:30 or later." The limit is written already. */
  tooEarly: (min: string) => string;
  /** Default "Enter 24 December 2026 at 14:30 or earlier." */
  tooLate: (max: string) => string;
  /** Default "This date isn't available." */
  dateUnavailable: string;
  /** Default "This time isn't available." */
  timeUnavailable: string;
}

const english = {
  choose: "Choose date and time",
  change: (dateTime) => `Change date and time, ${dateTime}`,
  times: (date) => (date ? `Times on ${date}` : "Times"),
  noTimes: "No times available.",
  now: "Now",
  done: "Done",
  timeZone: "Time zone",
  twice: (time) => `${time} comes twice on this day, as the clocks go back.`,
  timeInZone: (time, zone) => `${time} (${zone})`,
  moved: (time, to) =>
    `${time} doesn't exist on this day, as the clocks go forward. It is ${to} now.`,
  incomplete: incompleteText,
  impossible: "This month doesn't have that many days.",
  tooEarly: (min) => `Enter ${min} or later.`,
  tooLate: (max) => `Enter ${max} or earlier.`,
  dateUnavailable: "This date isn't available.",
  timeUnavailable: "This time isn't available.",
} satisfies Partial<DateTimePickerLabels>;

export interface DateTimePickerProps
  extends Pick<DateSettings, "locale" | "weekStartsOn" | "hourCycle" | "now"> {
  /**
   * The value, when you keep it yourself. Without a time zone it is what a clock shows,
   * "2026-12-24T14:30". With one it is a moment, "2026-12-24T14:30:00Z". `null` is empty.
   */
  value?: string | null | undefined;
  /** What it starts with, and goes back to when the form resets. Default empty. */
  defaultValue?: string | null | undefined;
  /** Runs with a whole date and time, typed or chosen, and with `null` when the picker is emptied. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** Whose clock it shows, such as "Europe/London". The value is a moment then. Use with `onTimeZoneChange`. */
  timeZone?: TimeZoneId | undefined;
  /** The same at the start, and after a reset of the form, when you don't keep it yourself. */
  defaultTimeZone?: TimeZoneId | undefined;
  /** Runs when another zone is chosen. `onValueChange` runs after it, if the moment moves too. */
  onTimeZoneChange?: ((timeZone: TimeZoneId) => void) | undefined;
  /** Lets people choose the zone, below the times. It needs a zone to start from. Default `false`. */
  showTimeZoneSelect?: boolean | undefined;
  /** Another zone keeps the time on the clock and moves the moment. `false` keeps the moment. Default `true`. */
  keepWallTime?: boolean | undefined;
  /** The first moment allowed, written as the value is, or a day. */
  min?: string | null | undefined;
  /** The last moment allowed, written as the value is, or a day with all its hours. */
  max?: string | null | undefined;
  /** What a time ends with: "minute", or "second" for "14:30:05". Default `"minute"`. */
  granularity?: "minute" | "second" | undefined;
  /** How many minutes lie between two times on offer. Others can still be typed. Default 15. */
  step?: number | undefined;
  /** The time a day gets when it is pressed first. Default: the next step from now for today, else "09:00". */
  defaultTime?: PlainTime | undefined;
  /** Days that can't be taken: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** Rules out some times. It gets one such as "14:30", and its day. */
  isTimeDisabled?: ((time: PlainTime, date: PlainDate) => boolean) | undefined;
  /** What is chosen in the panel counts only once "Apply" is pressed. Default `false`. */
  needsConfirm?: boolean | undefined;
  /** The name the value is submitted under. */
  name?: string | undefined;
  /** The id of a form that isn't around the picker. */
  form?: string | undefined;
  /** Refuses an empty value. Default `false`. */
  required?: boolean | undefined;
  /** Takes the picker out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The value can be read and submitted but not changed. The panel still opens. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks the picker as wrong, whatever is in it. In a Field, use the Field's `invalid`. */
  invalid?: boolean | undefined;
  /** Whether the popup is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it starts open, when you don't. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. `details` has the reason, and `cancel()`. */
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof DateTimePickerLabels]?: DateTimePickerLabels[Name] | undefined }
    | undefined;
  /** A DateTimePickerField or a DateTimePickerTrigger, and a DateTimePickerContent. */
  children?: ReactNode | undefined;
}

interface PickerContextValue
  extends Pick<DateTimePickerProps, "defaultTime" | "showTimeZoneSelect"> {
  step: number;
  needsConfirm: boolean;
  keepWallTime: boolean;
  value: string | null;
  rules: DateTimeRules;
  commit: (value: string | null, zone?: TimeZoneId | undefined) => void;
  control: Pick<
    DateTimePickerProps,
    "name" | "form" | "required" | "disabled" | "readOnly" | "invalid"
  >;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a DateTimePicker.`);
  return picker;
}

function usePickerWords() {
  const settings = useDateSettings();
  const words = {
    ...english,
    ...(settings.labels as DateLabels & Partial<DateTimePickerLabels>),
  };
  return { settings, words };
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOf(name: string, text: string, zone: TimeZoneId | undefined) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.error(
    `Glowyx UI: DateTimePicker can't take the ${name} ${JSON.stringify(text)}. ${
      zone
        ? `With a time zone it needs a moment, such as "2026-12-24T14:30:00Z": without its own zone the text could mean another hour for everybody. If it is what a clock there shows, convert it first: toInstant(text, ${JSON.stringify(zone)}).`
        : 'Without a time zone it needs what a clock shows, such as "2026-12-24T14:30". For a moment, set `timeZone`.'
    }`,
  );
}

/** Holds the date and time, and whether the popup is open. It draws nothing itself. */
export function DateTimePicker(props: DateTimePickerProps) {
  const { value: ownValue, defaultValue = null, onValueChange, onTimeZoneChange } = props;
  const { min, max, granularity, isDateDisabled, isTimeDisabled, step = 15 } = props;
  const { name, form, required, disabled, readOnly, invalid, defaultTime } = props;
  const { needsConfirm = false, keepWallTime = true, showTimeZoneSelect } = props;
  const { locale, weekStartsOn, hourCycle, now, labels, open, defaultOpen, onOpenChange } = props;
  const { key: resets, ref: resetRef } = useFormReset<HTMLElement>();
  const [zone, setZone] = useResetValue(resets, props.timeZone, props.defaultTimeZone);
  const [held, setHeld] = useResetValue(resets, ownValue, defaultValue);
  const value = held && isDateTime(held, zone) ? held : null;

  const bad = Object.entries({ value: held, min, max }).find(
    ([name, text]) => text && !isDateTime(text, zone) && (name === "value" || !isPlainDate(text)),
  );
  const [badName, badText] = bad ?? [];
  useEffect(() => {
    if (badName && badText) warnOf(badName, badText, zone);
  }, [badName, badText, zone]);

  const commit = (next: string | null, nextZone = zone) => {
    if (nextZone && nextZone !== zone) {
      setZone(nextZone);
      onTimeZoneChange?.(nextZone);
    }
    if (isSameDateTime(next, value, zone)) return;
    setHeld(next);
    onValueChange?.(next);
  };
  const seconds = granularity === "second";
  return (
    <DateSettingsProvider
      {...{ locale, weekStartsOn, hourCycle, now, timeZone: zone }}
      labels={labels as Partial<DateLabels> | undefined}
    >
      <DatePopup
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        resetRef={resetRef}
        resets={resets}
        disabled={disabled}
      >
        <PickerContext.Provider
          value={{
            ...{ value, commit, needsConfirm, keepWallTime, showTimeZoneSelect, defaultTime },
            // One that isn't a number of minutes would never end.
            step: Math.min(Math.max(Math.trunc(step) || 1, 1), 1440),
            rules: { zone, seconds, min, max, isDateDisabled, isTimeDisabled },
            control: { name, form, required, disabled, readOnly, invalid },
          }}
        >
          {props.children}
        </PickerContext.Provider>
      </DatePopup>
    </DateSettingsProvider>
  );
}

/** How a value is written, and the zone behind it. */
function useWriting(rules: DateTimeRules) {
  const { settings, words } = usePickerWords();
  const { locale, hourCycle } = settings;
  const now = useNow({ every: "hour", now: settings.now });
  const { zone, seconds } = rules;
  return {
    settings,
    words,
    write: (wall: string, dateStyle: FormatDateOptions["dateStyle"] = "long") =>
      formatDate(wall, {
        ...{ locale, hourCycle, dateStyle },
        timeStyle: seconds ? "medium" : "short",
      }),
    writeTime: (wall: string) => formatTimeOfDay(wall.slice(11), { locale, hourCycle, seconds }),
    /** "CET", or "GMT+1" on the hour that comes twice, where the name alone may not tell which it is. */
    zoneOf: (value: string | null) => {
      const at = value ?? now;
      if (!zone || at === null) return undefined;
      const isTwice = value !== null && valuesAt(wallOf(value, rules), zone).length > 1;
      return timeZoneLabel(at, zone, locale, isTwice ? "offset" : "short");
    },
  };
}

export interface DateTimePickerFieldOwnProps {
  /** The height and the text, as Input's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** In front of the parts, such as an icon. */
  prefix?: ReactNode | undefined;
  /** Shows a button that empties the field. Default `false`. */
  clearable?: boolean | undefined;
  /** Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((reason: DateTimePickerProblem) => void) | undefined;
  /** The first part, to focus the field from code. */
  inputRef?: Ref<HTMLInputElement> | undefined;
  /** Puts the focus in the first part when the field appears. */
  autoFocus?: boolean | undefined;
}

export type DateTimePickerFieldProps = DateTimePickerFieldOwnProps &
  Omit<
    ComponentPropsWithoutRef<"div">,
    keyof DateTimePickerFieldOwnProps | "children" | "defaultValue"
  >;

const noteClasses = "m-0 text-pretty text-muted-foreground text-sm";

/**
 * A field to type the date and the time in, with a button for the panel at its end. `aria-label`,
 * every other prop and `ref` go to the frame, which is a group.
 */
export const DateTimePickerField = forwardRef<HTMLDivElement, DateTimePickerFieldProps>(
  function DateTimePickerField(
    {
      size = "md",
      clearable = false,
      variant,
      prefix,
      onInvalid,
      inputRef,
      autoFocus,
      className,
      onKeyDown,
      onFocusCapture,
      onBlur,
      ...props
    },
    forwardedRef,
  ) {
    const { value, rules, commit, step, control } = usePicker("DateTimePickerField");
    const { settings, words, write, writeTime, zoneOf } = useWriting(rules);
    const { locale, hourCycle } = settings;
    const { announce, region } = useAnnounce();
    const frame = useDatePopupFrame();
    const ref = useMergedRefs<HTMLDivElement>(frame.ref, forwardedRef);
    /** A time the clocks leave out. It stays as it was typed until the focus leaves the parts. */
    const [typed, setTyped] = useState<{ wall: string; value: string } | null>(null);
    const [note, setNote] = useState<{ text: string; value: string } | null>(null);

    const real = value && wallOf(value, rules);
    const shown = typed && typed.value === value ? typed.wall : real;
    const momentFor = (wall: string) =>
      value && wall === shown ? value : valueAt(wall, rules, value).value;
    const limits = { min: wallLimit(rules, "min"), max: wallLimit(rules, "max") };
    const check = (wall: string): DateTimeProblem | undefined =>
      problemOf(momentFor(wall), rules) ?? undefined;
    const writeLimit = (limit: string | undefined) =>
      limit?.includes("T")
        ? write(limit)
        : limit
          ? formatDate(limit, { locale, dateStyle: "long" })
          : "";
    return (
      <>
        <DateTimeFrame
          {...props}
          {...{ size, clearable, variant, prefix, inputRef, autoFocus, control, settings, region }}
          {...limits}
          ref={ref}
          tokens={dateFieldOrder(locale, rules.seconds ? "second" : "minute", { hourCycle })}
          wall={shown}
          momentFor={momentFor}
          onValueChange={(wall) => {
            const next = wall === null ? null : valueAt(wall, rules, value);
            setTyped(wall !== null && next?.isMoved ? { wall, value: next.value } : null);
            commit(next?.value ?? null);
          }}
          check={check}
          step={step}
          onSettle={() => {
            if (!typed || typed.value !== value || !real) return;
            const text = words.moved(writeTime(typed.wall), writeTime(real));
            setTyped(null);
            setNote({ text, value });
            announce(text);
          }}
          onInvalid={onInvalid}
          explain={(problem, missing, wall) => {
            if (problem === "incomplete") return words.incomplete(missing);
            if (problem === "impossible") return words.impossible;
            if (problem === "too-early") return words.tooEarly(writeLimit(limits.min));
            if (problem === "too-late") return words.tooLate(writeLimit(limits.max));
            return matchesDate(wall?.slice(0, 10) ?? "", rules.isDateDisabled)
              ? words.dateUnavailable
              : words.timeUnavailable;
          }}
          className={cn(openFrameClasses, className)}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            frame.onKeyDown(event);
          }}
          onFocusCapture={(event) => {
            onFocusCapture?.(event);
            frame.onFocusCapture(event);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            frame.onBlur(event);
          }}
          zone={zoneOf(value)}
          buttonLabel={real ? words.change(write(real, "full")) : words.choose}
        />
        {note && note.value === value && (
          <p data-slot="date-time-picker-note" className={noteClasses}>
            {note.text}
          </p>
        )}
      </>
    );
  },
);

export interface DateTimePickerTriggerOwnProps
  extends Omit<
    FieldTriggerOwnProps,
    "showClear" | "onClear" | "clearLabel" | "popup" | "required" | "readOnly" | "invalid"
  > {
  /** How the day is written: "24/12/2026", "24 Dec 2026", "24 December 2026", or with its weekday. Default `"medium"`. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** Shows a button that empties the picker. Default `false`. */
  clearable?: boolean | undefined;
  /** Writes the value your own way. It isn't called while there is none. */
  children?: ((value: string) => ReactNode) | undefined;
}

export type DateTimePickerTriggerProps = DateTimePickerTriggerOwnProps &
  Omit<FieldTriggerProps, keyof FieldTriggerOwnProps | "children" | "disabled">;

/** What a control without parts to type in says of a value that is out of bounds. */
function messageFor(
  value: string | null,
  rules: DateTimeRules,
  words: ReturnType<typeof usePickerWords>["words"],
) {
  if (!value || !problemOf(value, rules)) return undefined;
  const day = wallOf(value, rules).slice(0, 10);
  const [first, last] = (["min", "max"] as const).map((end) => wallLimit(rules, end)?.slice(0, 10));
  const isDayOut = clampDate(day, first, last) !== day || matchesDate(day, rules.isDateDisabled);
  return isDayOut ? words.dateUnavailable : words.timeUnavailable;
}

/** A field that is all button and shows the date and the time, for where nobody types. */
export const DateTimePickerTrigger = forwardRef<HTMLButtonElement, DateTimePickerTriggerProps>(
  function DateTimePickerTrigger({ dateStyle = "medium", placeholder, children, ...props }, ref) {
    const { value, rules, commit, control } = usePicker("DateTimePickerTrigger");
    const { words, write, zoneOf } = useWriting(rules);
    const group = useFieldGroup({ ...control, value, message: messageFor(value, rules, words) });
    const zone = zoneOf(value);
    return (
      <DatePopupTrigger
        data-slot="date-time-picker-trigger"
        {...props}
        ref={ref}
        group={group}
        text={
          value &&
          (children ? (
            children(value)
          ) : (
            <>
              {write(wallOf(value, rules), dateStyle)}
              {zone && (
                <span
                  data-slot="date-time-picker-zone"
                  className="ps-2 text-muted-foreground"
                  suppressHydrationWarning
                >
                  {zone}
                </span>
              )}
            </>
          ))
        }
        label={words.choose}
        placeholder={placeholder ?? words.choose}
        required={control.required}
        readOnly={control.readOnly}
        clearLabel={words.clear}
        onClear={() => commit(null)}
      />
    );
  },
);

export interface DateTimePickerContentOwnProps {
  /** Draws the panel in the page, in place of a field and a popup. Default `false`. */
  inline?: boolean | undefined;
  /**
   * One list of times, or columns of hours and minutes. Default `"list"` for steps of 15 minutes or
   * more, else `"columns"`.
   */
  times?: "list" | "columns" | undefined;
  /** Shows a button that takes the present time. Default `true`. */
  showNow?: boolean | undefined;
  /** Shows a button that empties the picker. Default `true`, and `false` when it is `required`. */
  showClear?: boolean | undefined;
  /** Stands below the times, above the buttons. */
  children?: ReactNode | undefined;
}

export type DateTimePickerContentProps =
  | (DateTimePickerContentOwnProps & { inline?: false | undefined } & Omit<
        PopoverContentProps,
        "children"
      >)
  | (DateTimePickerContentOwnProps & { inline: true } & Omit<
        HTMLAttributes<HTMLDivElement>,
        "children"
      >);

type PanelProps = Omit<DateTimePickerContentOwnProps, "inline">;

// Beside each other the calendar says how high the times are, and they scroll in that room. Below it
// a list is one row that scrolls sideways, so that the popup fits a phone.
const layouts = {
  narrow: {
    box: "w-98",
    main: "@min-[23rem]:flex-row",
    side: "@min-[23rem]:relative @min-[23rem]:w-26 @min-[23rem]:flex-1 @min-[23rem]:border-s @min-[23rem]:border-t-0 @min-[23rem]:pt-0",
    list: "flex-row overflow-x-auto [scrollbar-width:none] @min-[23rem]:absolute @min-[23rem]:inset-0 @min-[23rem]:max-h-none @min-[23rem]:flex-col @min-[23rem]:overflow-x-hidden @min-[23rem]:[scrollbar-width:thin]",
    columns:
      "[&>*]:max-h-36 @min-[23rem]:absolute @min-[23rem]:inset-0 @min-[23rem]:[&>*]:max-h-none",
  },
  wide: {
    box: "w-116",
    main: "@min-[27rem]:flex-row",
    side: "@min-[27rem]:relative @min-[27rem]:w-42 @min-[27rem]:flex-1 @min-[27rem]:border-s @min-[27rem]:border-t-0 @min-[27rem]:pt-0",
    list: "",
    columns:
      "[&>*]:max-h-36 @min-[27rem]:absolute @min-[27rem]:inset-0 @min-[27rem]:[&>*]:max-h-none",
  },
};

function useLayout(times: DateTimePickerContentOwnProps["times"]) {
  const { step, rules } = usePicker("DateTimePickerContent");
  const { hourCycle } = useDateSettings();
  const isList = (times ?? (step >= 15 && !rules.seconds ? "list" : "columns")) === "list";
  return {
    isList,
    layout: layouts[!isList && (hourCycle === 12 || rules.seconds) ? "wide" : "narrow"],
  };
}

/**
 * The panel: the calendar, the times beside it, and the buttons. In a popup it takes PopoverContent's
 * props. With `inline` it is the whole control in the page, and takes those of a div.
 */
export const DateTimePickerContent = forwardRef<HTMLDivElement, DateTimePickerContentProps>(
  function DateTimePickerContent(props, ref) {
    const { inline, times, showNow, showClear, children, ...rest } = props;
    const { words } = usePickerWords();
    const { layout } = useLayout(times);
    const panel = { times, showNow, showClear, children };
    // `inline` says which of the two these are, which its absence from them hides.
    if (inline) {
      const div = rest as HTMLAttributes<HTMLDivElement>;
      return <InlinePanel {...div} ref={ref} panel={panel} box={layout.box} />;
    }
    const { className, ...popup } = rest as Omit<PopoverContentProps, "children">;
    return (
      <DatePopupContent
        ref={ref}
        data-slot="date-time-picker-content"
        label={words.choose}
        className={mergeClassName([layout.box, "max-w-(--available-width)"], className)}
        {...popup}
      >
        <Panel {...panel} />
      </DatePopupContent>
    );
  },
);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

interface InlinePanelProps extends HTMLAttributes<HTMLDivElement> {
  panel: PanelProps;
  box: string;
}

const InlinePanel = forwardRef<HTMLDivElement, InlinePanelProps>(function InlinePanel(
  { panel, box, className, "aria-describedby": describedBy, ...props },
  forwardedRef,
) {
  const { value, rules, control } = usePicker("DateTimePickerContent");
  const { words } = usePickerWords();
  const { frameRef } = useDatePopup();
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs<HTMLDivElement>(root, frameRef, forwardedRef);
  const group = useFieldGroup({ ...control, value, message: messageFor(value, rules, words) });
  // A wrong value or a press on the label leads to the one day that Tab reaches.
  const focusRef = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return (
          root.current?.querySelector<HTMLElement>("[data-slot=calendar-day][tabindex='0']") ?? null
        );
      },
    }),
    [],
  );
  const { "aria-labelledby": labelledBy, "aria-describedby": told, ...rootProps } = group.rootProps;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this
    <div
      {...rootProps}
      role="group"
      aria-labelledby={props["aria-label"] ? undefined : labelledBy}
      aria-label={labelledBy ? undefined : words.choose}
      {...props}
      ref={ref}
      aria-describedby={[told, describedBy].filter(Boolean).join(" ") || undefined}
      data-slot="date-time-picker-inline"
      className={cn(
        "relative flex max-w-full flex-col rounded-lg border border-border bg-card p-2 text-card-foreground",
        "data-invalid:border-destructive forced-colors:data-invalid:border-dashed",
        box,
        className,
      )}
    >
      {/* In a Field these controls would take its label, and be checked in its place. */}
      <BaseField.Root render={contentsOnly}>
        <Panel {...panel} isInline isDisabled={group.disabled} />
      </BaseField.Root>
      <FieldGroupInput {...group.inputProps} focusRef={focusRef} />
    </div>
  );
});

/** What the panel shows. While something is missing, or waits for "Apply", it doesn't count yet. */
interface Draft {
  zone: TimeZoneId | undefined;
  value: string | null;
  /** The day or the time that is chosen while the other is missing. */
  day: PlainDate | null;
  time: PlainTime | null;
  /** The value and the zone it was begun with. Others, such as typed ones, make it out of date. */
  of: string;
}

const keyOf = (value: string | null, zone: TimeZoneId | undefined) => `${value} ${zone}`;

/** The panel's own state goes when a popup closes, and with it what wasn't applied. */
function Panel({
  times,
  showNow = true,
  showClear,
  children,
  isInline = false,
  isDisabled = false,
}: PanelProps & { isInline?: boolean; isDisabled?: boolean }) {
  const picker = usePicker("DateTimePickerContent");
  const { commit, needsConfirm, keepWallTime, step, defaultTime, control } = picker;
  const { close } = useDatePopup();
  const known = keyOf(picker.value, picker.rules.zone);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [note, setNote] = useState<{ text: string; value: string | null } | null>(null);
  const isCurrent = draft?.of === known;
  const zone = isCurrent ? draft.zone : picker.rules.zone;
  const value = isCurrent ? draft.value : picker.value;
  const rules = { ...picker.rules, zone };
  const { settings, words, writeTime } = useWriting(rules);
  const { locale } = settings;
  const { announce, region } = useAnnounce();
  const { isList, layout } = useLayout(times);
  const now = useNow({ now: settings.now });
  const isOff = control.disabled || isDisabled;
  const isLocked = isOff || control.readOnly;

  const wall = value && wallOf(value, rules);
  const day = wall ? wall.slice(0, 10) : isCurrent ? draft.day : null;
  const time = wall ? wall.slice(11) : isCurrent ? draft.time : null;
  const nowWall = now === null ? null : toWallTime(now, zone ?? settings.timeZone);
  const twice = wall && zone ? valuesAt(wall, zone) : [];

  const put = (next: Partial<Omit<Draft, "of">>, noted?: string) => {
    const to = { zone, value: null, day: null, time: null, ...next };
    const isPending = needsConfirm || Boolean(to.value === null && (to.day || to.time));
    // Another zone counts at once also where the rest is missing.
    const isZoneOnly = !needsConfirm && to.zone !== zone;
    if (!isPending) commit(to.value, to.zone);
    else if (isZoneOnly) commit(picker.value, to.zone);
    setDraft(isPending ? { ...to, of: isZoneOnly ? keyOf(picker.value, to.zone) : known } : null);
    setNote(noted ? { text: noted, value: to.value } : null);
    if (noted) announce(noted);
  };
  /** Takes what the clocks show, and says so where they don't show it. */
  const putWall = (next: string, to = rules, last = value) => {
    const { value: at, isMoved } = valueAt(next, to, last);
    const isDouble = to.zone !== undefined && valuesAt(next, to.zone).length > 1;
    put(
      { zone: to.zone, value: at },
      isMoved
        ? words.moved(writeTime(next), writeTime(wallOf(at, to)))
        : isDouble
          ? words.twice(writeTime(next))
          : undefined,
    );
    return isDouble;
  };
  const finish = () => {
    if (!isInline && !needsConfirm) close();
  };

  const pressDay = (pressed: PlainDate) => {
    const wish = { time, defaultTime, now: nowWall, step };
    const at = timeFor(pressed, rules, wish);
    if (at) putWall(`${pressed}T${at}`);
    else put({ day: pressed, time });
  };
  const pressTime = (pressed: PlainTime) => {
    if (!day) put({ time: pressed });
    else if (!putWall(`${day}T${pressed}`) && isList) finish();
  };
  const pressZone = (next: TimeZoneId) => {
    const to = { ...rules, zone: next };
    if (wall && keepWallTime) putWall(wall, to, null);
    else put({ zone: next, value, day, time });
  };

  // One chosen already is no change, but whoever presses it is done.
  const again = (target: EventTarget) => {
    const isChosen = (target as Element).closest("[role=option][data-selected]");
    if (isChosen && value && twice.length < 2 && !isLocked) finish();
  };
  /** Enter in the columns, where the keys have chosen the time already. */
  const enter = () => {
    if (value && twice.length < 2) finish();
  };
  const present = now === null ? null : valueNow(now, settings.timeZone, step, rules);
  const dayName = day && formatDate(day, { locale, dateStyle: "long" });
  const [first, last] = (["min", "max"] as const).map((end) => wallLimit(rules, end)?.slice(0, 10));
  const today = nowWall?.slice(0, 10);
  return (
    <DateSettingsProvider timeZone={zone}>
      <div data-slot="date-time-picker-panel" className="@container relative flex flex-col gap-2">
        <div data-slot="date-time-picker-main" className={cn("flex flex-col gap-2", layout.main)}>
          <Calendar
            aria-label={words.chooseDate}
            className="mx-auto shrink-0"
            value={day}
            // A press on the chosen day says "this one", and not "none".
            onValueChange={(next) => pressDay(next ?? (day as PlainDate))}
            min={first}
            max={last}
            isDateDisabled={rules.isDateDisabled}
            disabled={isOff}
            readOnly={control.readOnly}
          />
          <div
            data-slot="date-time-picker-times"
            className={cn("-mx-2 border-border border-t pt-1", layout.side)}
          >
            <Times
              {...{ day, time, rules, step, isList, isOff, again, enter }}
              label={words.times(dayName)}
              readOnly={control.readOnly}
              isToday={!!today && (day ?? clampDate(today, first, last)) === today}
              isReady={now !== null}
              onChoose={pressTime}
              className={isList ? layout.list : layout.columns}
            />
          </div>
        </div>
        {twice.length > 1 && wall && zone && (
          <div data-slot="date-time-picker-twice" className="flex flex-col gap-2 px-1">
            <p data-slot="date-time-picker-note" className={noteClasses}>
              {words.twice(writeTime(wall))}
            </p>
            <SegmentedControl
              fullWidth
              size="sm"
              aria-label={words.twice(writeTime(wall))}
              value={twice.find((one) => isSameDateTime(one, value, zone)) ?? null}
              onValueChange={(next) => next && put({ value: next })}
              disabled={isOff}
              readOnly={control.readOnly}
            >
              {twice.map((one) => (
                <SegmentedControlItem
                  key={one}
                  value={one}
                  disabled={problemOf(one, rules) !== null}
                >
                  {/* From right to left the brackets would come apart. */}
                  <bdi>{words.timeInZone(writeTime(wall), timeZoneLabel(one, zone, locale))}</bdi>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        )}
        {picker.showTimeZoneSelect && zone && (
          <TimeZoneSelect
            size="sm"
            aria-label={words.timeZone}
            value={zone}
            onValueChange={(next) => next && next !== zone && pressZone(next)}
            at={value ?? undefined}
            disabled={isOff}
            readOnly={control.readOnly}
          />
        )}
        {note && note.value === value && twice.length < 2 && (
          <p data-slot="date-time-picker-note" className={cn(noteClasses, "px-1")}>
            {note.text}
          </p>
        )}
        {children}
        <div
          data-slot="date-time-picker-footer"
          className={cn(
            "-mx-2 -mb-2 flex flex-wrap items-center gap-1 border-border border-t p-2 empty:hidden",
            // On a low screen the calendar scrolls, and the buttons stay in reach.
            !isInline && "sticky -bottom-2 z-10 bg-popover",
          )}
        >
          {showNow && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isLocked || !present}
              onClick={() => put({ value: present })}
            >
              {words.now}
            </Button>
          )}
          {(showClear ?? !control.required) && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isLocked || !(value || day || time)}
              // It is off once it is pressed, and must not drop the focus out of the popup.
              focusableWhenDisabled
              onClick={() => put({})}
            >
              {words.clear}
            </Button>
          )}
          {needsConfirm ? (
            <span data-slot="date-time-picker-confirm" className="ms-auto flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(null);
                  setNote(null);
                  close();
                }}
              >
                {words.cancel}
              </Button>
              <Button
                size="sm"
                disabled={isLocked || Boolean(value === null && (day || time))}
                focusableWhenDisabled
                onClick={() => {
                  commit(value, zone);
                  setDraft(null);
                  close();
                }}
              >
                {words.apply}
              </Button>
            </span>
          ) : (
            !isInline && (
              <Button size="sm" className="ms-auto" onClick={close}>
                {words.done}
              </Button>
            )
          )}
        </div>
        {region}
      </div>
    </DateSettingsProvider>
  );
}

interface TimesProps {
  day: PlainDate | null;
  time: PlainTime | null;
  rules: DateTimeRules;
  step: number;
  isList: boolean;
  isOff: boolean;
  readOnly: boolean | undefined;
  /** Whether the dot beside the present time says something true. */
  isToday: boolean;
  /** Whether the present time is known, at which an empty list opens. */
  isReady: boolean;
  label: string;
  onChoose: (time: PlainTime) => void;
  again: (target: EventTarget) => void;
  enter: () => void;
  className: string;
}

function Times({
  day,
  time,
  rules,
  step,
  isList,
  isOff,
  readOnly,
  isToday,
  isReady,
  label,
  onChoose,
  again,
  enter,
  className,
}: TimesProps) {
  const { words } = usePickerWords();
  const list = useRef<HTMLDivElement>(null);
  const isFree = day ? freeTimesOn(day, rules) : null;
  /** The limits of this day alone. */
  const [min, max] = (["min", "max"] as const).map((end) => {
    const limit = day ? wallLimit(rules, end) : undefined;
    return limit?.startsWith(`${day}T`) ? limit.slice(11) : undefined;
  });

  // The list brings the time into view from top to bottom. As a row it has to be done here.
  useIsomorphicLayoutEffect(() => {
    const row = list.current;
    const target = row?.querySelector<HTMLElement>("[data-picker-target]");
    if (!row || !target || row.contains(row.ownerDocument.activeElement)) return;
    const [box, own] = [row.getBoundingClientRect(), target.getBoundingClientRect()];
    // A popup that is still growing in measures smaller than it scrolls.
    const scale = box.width / row.offsetWidth || 1;
    row.scrollLeft += (own.left + own.width / 2 - (box.left + box.width / 2)) / scale;
  }, [time, min, max, isReady]);

  const picker = {
    value: time,
    onValueChange: (next: PlainTime | null) => next && onChoose(next),
    step,
    granularity: rules.seconds ? ("second" as const) : ("minute" as const),
    disabled: isOff,
    readOnly,
    labels: { choose: label, none: words.noTimes },
    isTimeDisabled: isFree ? (one: PlainTime) => !isFree(one) : undefined,
  };
  return (
    // Begun anew for other limits, it opens at the chosen time again.
    <TimePicker key={`${min} ${max}`} {...picker} min={min} max={max}>
      {isList ? (
        <TimePickerList
          ref={list}
          onClick={(event) => again(event.target)}
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            const { key, currentTarget, target } = event;
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            if (key === "Enter" || key === " ") again(target);
            if (key !== "ArrowLeft" && key !== "ArrowRight") return;
            // Where it is a row, these are the keys one tries.
            const isForward =
              (key === "ArrowRight") === (getComputedStyle(currentTarget).direction !== "rtl");
            const option = (target as Element)[
              isForward ? "nextElementSibling" : "previousElementSibling"
            ];
            event.preventDefault();
            (option as HTMLElement | null)?.focus();
          }}
          className={cn(className, !isToday && "[&_[data-slot=time-picker-now]]:hidden")}
        />
      ) : (
        <TimePickerColumns
          onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === "Enter") enter();
          }}
          className={className}
        />
      )}
    </TimePicker>
  );
}
