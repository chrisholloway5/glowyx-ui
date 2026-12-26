"use client";

import { cn } from "cn";
import {
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { type FieldGroupList, useFieldGroup } from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type FormatDateOptions, formatDate, formatDateRange } from "../../lib/date-format.js";
import { DatePresetsLinkContext } from "../../lib/date-presets-link.js";
import { countRange, countText } from "../../lib/date-range-text.js";
import {
  clampDate,
  type DateRange,
  matchesDate,
  type PlainDate,
  type PlainTime,
} from "../../lib/date-utils.js";
import { Button } from "./button.js";
import type { CalendarMark } from "./calendar-parts.js";
import {
  DatePopup,
  DatePopupButton,
  DatePopupContent,
  DatePopupTrigger,
  openFrameClasses,
  useDatePopup,
  useDatePopupFrame,
} from "./date-picker-parts.js";
import {
  DateRangeField,
  type DateRangeFieldProps,
  type DateRangeSide,
} from "./date-range-field.js";
import {
  type PresetsChoice,
  panelFooterClasses,
  RangePanel,
  useRangeView,
} from "./date-range-picker-parts.js";
import { Field, FieldLabel } from "./field.js";
import type { FieldTriggerOwnProps, FieldTriggerProps } from "./field-trigger.js";
import type { PopoverContentProps, PopoverProps } from "./popover.js";
import {
  RangeCalendar,
  type RangeCalendarLabels,
  type RangeCalendarProps,
  type RangeDateMatcher,
} from "./range-calendar.js";
import { TimeField } from "./time-field.js";

export interface DateRangePickerLabels extends RangeCalendarLabels {
  /** The name of the popup, and of the button that opens it. Default "Choose dates". */
  chooseDates: string;
  /** The same with a range chosen. Default "Change dates, 24–28 December 2026". */
  changeDates: (range: string) => string;
  /** Stands for an end that isn't chosen. Default "No date". */
  noDate: string;
  /** With `allowOpen`: the button that takes the last day away. Default "No end date". */
  noEnd: string;
  /** Default "Start time". */
  startTime: string;
  /** Default "End time". */
  endTime: string;
  /** Default "The end is before the start." */
  reversed: string;
}

const english = {
  chooseDates: "Choose dates",
  changeDates: (range) => `Change dates, ${range}`,
  noDate: "No date",
  noEnd: "No end date",
  startTime: "Start time",
  endTime: "End time",
  reversed: "The end is before the start.",
  outOfRange: "These days aren't available. Choose others.",
  chosen: (range, days) => `${range}, ${days}`,
} satisfies Partial<DateRangePickerLabels>;

export interface DateRangePickerProps
  extends Pick<DateSettings, "locale" | "timeZone" | "weekStartsOn" | "hourCycle" | "now"> {
  /** The range, when you keep it yourself: `{ start: "2026-12-24", end: "2026-12-28" }`. `null` is none. */
  value?: DateRange | null | undefined;
  /** The range at the start, and after a reset of the form. Default none. */
  defaultValue?: DateRange | null | undefined;
  /** Runs once for a whole range, typed or chosen, and with `null` when the picker is emptied. */
  onValueChange?: ((value: DateRange | null) => void) | undefined;
  /** What the dates end with: "day", or "minute" for "2026-12-24T14:30". Default `"day"`. */
  granularity?: "day" | "minute" | undefined;
  /** The times of a range that is chosen in the calendar. Default `["00:00", "23:59"]`. */
  defaultTimes?: readonly [start: PlainTime, end: PlainTime] | undefined;
  /** How many minutes the arrow keys add to a time. Default 1. */
  minuteStep?: number | undefined;
  /** The first date allowed. An earlier one can be typed and is then wrong. */
  min?: string | null | undefined;
  /** The last date allowed. */
  max?: string | null | undefined;
  /** How many days a range has at least, with both its ends. */
  minDays?: number | undefined;
  /** How many days a range has at most, with both its ends. */
  maxDays?: number | undefined;
  /** Days that can't be chosen: a list, or a function that also gets the end chosen first. */
  isDateDisabled?: RangeDateMatcher | undefined;
  /** A range may run over days that can't be chosen. Default `false`. */
  acrossDisabled?: boolean | undefined;
  /** One date alone is a range too: "from 1 January". Default `false`. */
  allowOpen?: boolean | undefined;
  /** A date that stays as it is while the other can be changed. */
  locked?: DateRangeSide | undefined;
  /**
   * What is chosen in the popup counts only once "Apply" is pressed. Default `false`, and `true` with
   * presets, with times and with `allowOpen`.
   */
  needsConfirm?: boolean | undefined;
  /** The names the start and the end are submitted under. */
  names?: readonly [start: string, end: string] | undefined;
  /** The id of a form that isn't around the picker. */
  form?: string | undefined;
  /** Refuses an empty value. Default `false`. */
  required?: boolean | undefined;
  /** Takes the picker out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The value can be read and submitted but not changed. The calendar still opens. Default `false`. */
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
    | { [Name in keyof DateRangePickerLabels]?: DateRangePickerLabels[Name] | undefined }
    | undefined;
  /** A DateRangePickerField or a DateRangePickerTrigger, and a DateRangePickerContent. */
  children?: ReactNode | undefined;
}

type Shared = Pick<
  DateRangePickerProps,
  | "min"
  | "max"
  | "minDays"
  | "maxDays"
  | "isDateDisabled"
  | "acrossDisabled"
  | "allowOpen"
  | "locked"
  | "granularity"
  | "minuteStep"
  | "names"
  | "form"
  | "required"
  | "disabled"
  | "readOnly"
  | "invalid"
>;

interface PickerContextValue {
  shared: Shared;
  value: DateRange | null;
  commit: (value: DateRange | null) => void;
  needsConfirm: boolean | undefined;
  defaultTimes: readonly [PlainTime, PlainTime];
  /** The end that somebody wants to change by itself. */
  side: DateRangeSide | null;
  setSide: (side: DateRangeSide | null) => void;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a DateRangePicker.`);
  return picker;
}

function usePickerWords() {
  const settings = useDateSettings();
  const words = {
    ...english,
    ...(settings.labels as DateLabels & Partial<DateRangePickerLabels>),
  };
  return { settings, words };
}

const wholeDays = ["00:00", "23:59"] as const;
const dayOf = (date: string | null | undefined): PlainDate | null => date?.slice(0, 10) || null;
const keyOf = (range: DateRange | null) => `${range?.start ?? ""}/${range?.end ?? ""}`;
const isSame = (a: DateRange | null, b: DateRange | null) => keyOf(a) === keyOf(b);
const orNull = (range: DateRange | null | undefined) =>
  range?.start || range?.end ? { start: range.start || null, end: range.end || null } : null;

/** Holds the range and whether the popup is open. It draws nothing itself. */
export function DateRangePicker({
  value: ownValue,
  defaultValue,
  onValueChange,
  defaultTimes = wholeDays,
  needsConfirm,
  locale,
  timeZone,
  weekStartsOn,
  hourCycle,
  now,
  labels,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...shared
}: DateRangePickerProps) {
  const { key: resets, ref: resetRef } = useFormReset<HTMLElement>();
  const [value, setValue] = useResetValue(
    resets,
    ownValue === undefined ? undefined : orNull(ownValue),
    orNull(defaultValue),
    isSame,
  );
  const [side, setSide] = useState<DateRangeSide | null>(null);
  const commit = (next: DateRange | null) => {
    if (isSame(next, value)) return;
    setValue(next);
    onValueChange?.(next);
  };
  return (
    <DateSettingsProvider
      {...{ locale, timeZone, weekStartsOn, hourCycle, now }}
      labels={labels as Partial<DateLabels> | undefined}
    >
      <DatePopup
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (!next && !details.isCanceled) setSide(null);
        }}
        resetRef={resetRef}
        resets={resets}
        disabled={shared.disabled}
      >
        <PickerContext.Provider
          value={{ shared, value, commit, needsConfirm, defaultTimes, side, setSide }}
        >
          {children}
        </PickerContext.Provider>
      </DatePopup>
    </DateSettingsProvider>
  );
}

/** The range in words, for a name. */
function useRangeName() {
  const { value, shared } = usePicker("DateRangePickerContent");
  const { settings, words } = usePickerWords();
  const { locale, hourCycle } = settings;
  if (!value) return words.chooseDates;
  const time = shared.granularity === "minute" && ({ hourCycle, timeStyle: "short" } as const);
  return words.changeDates(formatDateRange(value, { locale, dateStyle: "long", ...time }));
}

export type DateRangePickerFieldProps = Omit<
  DateRangeFieldProps,
  keyof DateRangePickerProps | "suffix"
> &
  Pick<DateRangeFieldProps, "labels">;

/** Under the end that the next press in the calendar changes. */
const choosingClasses = [
  "[&_[data-side]]:transition-shadow [&_[data-side]]:duration-150 motion-reduce:[&_[data-side]]:transition-none",
  "data-[choosing=start]:[&_[data-side=start]]:shadow-[0_2px_0_0_--theme(--color-primary)]",
  "data-[choosing=end]:[&_[data-side=end]]:shadow-[0_2px_0_0_--theme(--color-primary)]",
].join(" ");

/**
 * Two dates to type, with a button for the calendar at their end. It takes DateRangeField's props but
 * for the value and what DateRangePicker says already.
 */
export const DateRangePickerField = forwardRef<HTMLDivElement, DateRangePickerFieldProps>(
  function DateRangePickerField(
    { className, onKeyDown, onFocusCapture, onBlur, onFocus, ...props },
    forwardedRef,
  ) {
    const { shared, value, commit, side, setSide } = usePicker("DateRangePickerField");
    const { open } = useDatePopup();
    const frame = useDatePopupFrame();
    const ref = useMergedRefs<HTMLDivElement>(frame.ref, forwardedRef);
    const name = useRangeName();
    const sideOf = (target: EventTarget) =>
      ((target as Element).closest<HTMLElement>("[data-side]:not([data-locked])")?.dataset.side ??
        null) as DateRangeSide | null;
    return (
      <DateRangeField
        {...props}
        {...shared}
        ref={ref}
        value={value}
        onValueChange={(next) => {
          // The calendar shows what was typed, and goes there.
          setSide(null);
          commit(next);
        }}
        data-choosing={open ? (side ?? undefined) : undefined}
        className={cn(openFrameClasses, choosingClasses, className)}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          const pressed = sideOf(event.target);
          if (open && pressed) setSide(pressed);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!open && event.altKey && event.key === "ArrowDown") setSide(sideOf(event.target));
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
        suffix={
          <DatePopupButton
            data-slot="date-range-picker-button"
            size={props.size}
            disabled={shared.disabled}
            aria-label={name}
            suppressHydrationWarning
          />
        }
      />
    );
  },
);

export interface DateRangePickerTriggerOwnProps
  extends Omit<
    FieldTriggerOwnProps,
    "showClear" | "onClear" | "clearLabel" | "popup" | "required" | "readOnly" | "invalid"
  > {
  /** How the dates are written: "24/12/2026", "24 Dec 2026", or "24 December 2026". Default `"medium"`. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** Shows a button that empties the picker. Default `false`. */
  clearable?: boolean | undefined;
  /** Writes the range your own way. It isn't called while there is none. */
  children?: ((range: DateRange) => ReactNode) | undefined;
}

export type DateRangePickerTriggerProps = DateRangePickerTriggerOwnProps &
  Omit<FieldTriggerProps, keyof FieldTriggerOwnProps | "children" | "disabled">;

/** A field that is all button and shows the range, for where nobody types. */
export const DateRangePickerTrigger = forwardRef<HTMLButtonElement, DateRangePickerTriggerProps>(
  function DateRangePickerTrigger(
    { dateStyle = "medium", placeholder, clearable = false, children, ...props },
    ref,
  ) {
    const { shared, value, commit } = usePicker("DateRangePickerTrigger");
    const { min, max, isDateDisabled, allowOpen, locked, granularity } = shared;
    const { names, form, required, disabled, readOnly, invalid } = shared;
    const { settings, words } = usePickerWords();
    const { locale, hourCycle } = settings;
    const isOut = (date: string | null | undefined, anchor: string | null) =>
      date != null &&
      (clampDate(date, min, max) !== date ||
        (typeof isDateDisabled === "function"
          ? isDateDisabled(date.slice(0, 10), { anchor: dayOf(anchor) })
          : matchesDate(date.slice(0, 10), isDateDisabled)));
    const group = useFieldGroup({
      value: [value?.start ?? null, value?.end ?? null],
      name: names,
      required: required && allowOpen ? "any" : required,
      ...{ form, disabled, readOnly, invalid },
      message: ([start, end]: FieldGroupList) =>
        (locked !== "start" && isOut(start, null)) ||
        (locked !== "end" && isOut(end, start ?? null))
          ? words.outOfRange
          : undefined,
    });
    const time = granularity === "minute" && ({ hourCycle, timeStyle: "short" } as const);
    return (
      <DatePopupTrigger
        data-slot="date-range-picker-trigger"
        {...props}
        ref={ref}
        group={group}
        text={
          value &&
          (children ? children(value) : formatDateRange(value, { locale, dateStyle, ...time }))
        }
        label={words.chooseDates}
        placeholder={placeholder ?? words.chooseDates}
        required={required}
        readOnly={readOnly}
        clearable={clearable && !locked}
        clearLabel={words.clear}
        onClear={() => commit(null)}
      />
    );
  },
);

interface Draft {
  /** Days only. The times stand beside them. */
  range: DateRange;
  times: readonly [PlainTime | null, PlainTime | null];
  /** The value it was begun with. Another one, such as a typed one, makes it out of date. */
  of: string;
}

interface PanelContextValue extends Pick<Draft, "range" | "times"> {
  view: ReturnType<typeof useRangeView>;
  needsConfirm: boolean;
  /** The end that the next press changes. */
  next: DateRangeSide;
  /** What the calendar gets: with one end `null`, a press chooses that one. */
  open: DateRange;
  /** `isAll` says that nothing more is to come, though an end is missing. */
  choose: (range: DateRange, isAll?: boolean) => void;
  chooseSide: (side: DateRangeSide) => void;
  setTimes: (times: Draft["times"]) => void;
  /** Why it can't be applied, where that isn't plain to see. */
  problem: string | undefined;
  isComplete: boolean;
  apply: () => void;
}

const PanelContext = createContext<PanelContextValue | null>(null);

function usePanel(part: string): PanelContextValue {
  const panel = useContext(PanelContext);
  if (!panel) throw new Error(`Glowyx UI: ${part} must be inside a DateRangePickerContent.`);
  return panel;
}

const nothing: DateRange = { start: null, end: null };

/** What is chosen lives here while the popup is open, so closing it drops what wasn't applied. */
function DateRangePickerPanel({
  presets,
  children,
}: {
  presets: PresetsChoice;
  children: ReactNode;
}) {
  const { shared, value, commit, side, setSide, defaultTimes, ...picker } =
    usePicker("DateRangePickerContent");
  const { granularity, allowOpen, min, max, locked, disabled, readOnly } = shared;
  const { close, isByArrow } = useDatePopup();
  const { settings, words } = usePickerWords();
  const { locale } = settings;
  const { announce, region } = useAnnounce();
  const hasTime = granularity === "minute";
  const needsConfirm = picker.needsConfirm ?? (Boolean(presets) || hasTime || Boolean(allowOpen));

  const known = keyOf(value);
  const [draft, setDraft] = useState<Draft | null>(null);
  const current: Draft =
    draft?.of === known
      ? draft
      : {
          range: { start: dayOf(value?.start), end: dayOf(value?.end) },
          times: [
            value?.start?.slice(11, 16) || defaultTimes[0],
            value?.end?.slice(11, 16) || defaultTimes[1],
          ],
          of: known,
        };
  const { range, times } = current;
  const view = useRangeView(range, Boolean(presets));

  const compose = ({ range, times }: Pick<Draft, "range" | "times">): DateRange => {
    const at = (day: string | null | undefined, time: PlainTime | null) =>
      day ? (hasTime ? `${day}T${time}` : day) : null;
    return { start: at(range.start, times[0]), end: at(range.end, times[1]) };
  };
  const finished = (range: DateRange) =>
    range.start && range.end ? true : Boolean(allowOpen && (range.start || range.end));

  /** On the first or the last day that is allowed, a time beyond the limit gives way to it. */
  const timeOn = (day: string | null | undefined, time: PlainTime | null) => {
    const nearest = day && time ? clampDate(`${day}T${time}`, min, max) : "";
    return (nearest.slice(0, 10) === day && nearest.slice(11, 16)) || time;
  };
  const choose = (range: DateRange, isAll = Boolean(range.start && range.end)) => {
    setSide(null);
    const next: Draft = {
      ...current,
      range,
      times: [
        locked === "start" ? times[0] : timeOn(range.start, times[0]),
        locked === "end" ? times[1] : timeOn(range.end, times[1]),
      ],
    };
    if (needsConfirm || !isAll) {
      setDraft(next);
      return;
    }
    setDraft(null);
    commit(orNull(compose(next)));
    if (!isByArrow.current) close();
  };

  // An end that can't change leaves only the other one to choose.
  const lockedDate = locked && range[locked];
  const wanted: DateRangeSide | null = lockedDate
    ? locked === "start"
      ? "end"
      : "start"
    : (side ?? (range.start && !range.end ? "end" : range.end && !range.start ? "start" : null));
  const open: DateRange = wanted ? { ...range, [wanted]: null } : range;

  const isTimedWith = (times: Draft["times"]) =>
    !hasTime || ((!range.start || times[0]) && (!range.end || times[1]));
  const isOut = (date: string | null | undefined, side: DateRangeSide) =>
    hasTime && date && side !== locked && clampDate(date, min, max) !== date;
  const problemWith = (times: Draft["times"]) => {
    if (!isTimedWith(times)) return undefined;
    const { start, end } = compose({ range, times });
    if (start && end && end < start) return words.reversed;
    return isOut(start, "start") || isOut(end, "end") ? words.outOfRange : undefined;
  };
  const problem = problemWith(times);
  const isComplete =
    Boolean(isTimedWith(times)) && !problem && (finished(range) || (!range.start && !range.end));

  const panel: PanelContextValue = {
    ...{ range, times, view, needsConfirm, open, choose, problem, isComplete },
    next: wanted ?? "start",
    chooseSide: (next) => {
      setSide(next);
      const date = range[next];
      if (date) view.show({ start: date, end: date });
    },
    setTimes: (next) => {
      if (needsConfirm || !finished(range) || !isTimedWith(next) || problemWith(next)) {
        setDraft({ ...current, times: next });
        return;
      }
      setDraft(null);
      commit(orNull(compose({ range, times: next })));
    },
    apply: () => {
      commit(orNull(compose(current)));
      close();
    },
  };
  return (
    <PanelContext.Provider value={panel}>
      <DatePresetsLinkContext.Provider
        value={{
          value: range.start || range.end ? range : null,
          onValueChange: (next) => {
            choose(next);
            view.show(next);
            if (next.start && next.end) {
              const text = formatDateRange(next, { locale, dateStyle: "long" });
              const days = countRange({ start: next.start, end: next.end });
              announce(words.chosen(text, countText(days, "day", locale)));
            }
          },
          min: dayOf(min) ?? undefined,
          max: dayOf(max) ?? undefined,
          disabled: disabled || Boolean(locked),
          readOnly,
        }}
      >
        {children}
      </DatePresetsLinkContext.Provider>
      {region}
    </PanelContext.Provider>
  );
}

export interface DateRangePickerContentOwnProps {
  /**
   * Ready periods beside the calendar: `true` for all of `dateRangePresets`, or a list of some or your
   * own. Default `false`.
   */
  presets?: PresetsChoice | undefined;
}

export type DateRangePickerContentProps = DateRangePickerContentOwnProps & PopoverContentProps;

/**
 * The popup. Without children it is a DateRangePickerCalendar, and below it a DateRangePickerFooter
 * where something has to be applied. It takes PopoverContent's props.
 */
export const DateRangePickerContent = forwardRef<HTMLDivElement, DateRangePickerContentProps>(
  function DateRangePickerContent({ presets = false, children, ...props }, ref) {
    const name = useRangeName();
    return (
      <DatePopupContent ref={ref} data-slot="date-range-picker-content" label={name} {...props}>
        <DateRangePickerPanel presets={presets}>
          {children ?? <DefaultPanel presets={presets} />}
        </DateRangePickerPanel>
      </DatePopupContent>
    );
  },
);

function DefaultPanel({ presets }: { presets: PresetsChoice }) {
  const { view, needsConfirm } = usePanel("DateRangePickerContent");
  return (
    <>
      <RangePanel presets={presets} isWide={view.isWide}>
        <DateRangePickerCalendar />
      </RangePanel>
      {needsConfirm && <DateRangePickerFooter />}
    </>
  );
}

export type DateRangePickerCalendarProps = Omit<
  RangeCalendarProps,
  keyof DateRangePickerProps | "onDraftChange"
>;

/** The months in the popup, and with `granularity="minute"` the two times below them. It takes RangeCalendar's props but for the value and the limits. */
export const DateRangePickerCalendar = forwardRef<HTMLDivElement, DateRangePickerCalendarProps>(
  function DateRangePickerCalendar({ marks, className, ...props }, ref) {
    const { shared, side } = usePicker("DateRangePickerCalendar");
    const { min, max, locked, minDays, maxDays, isDateDisabled, acrossDisabled } = shared;
    const { disabled, readOnly, granularity } = shared;
    const { range, open, next, choose, view } = usePanel("DateRangePickerCalendar");
    const { words } = usePickerWords();
    // Beyond an end that can't change, a press would swap the two.
    const lockedDate = locked && dayOf(range[locked]);
    const from = locked === "start" && lockedDate ? lockedDate : dayOf(min);
    const to = locked === "end" && lockedDate ? lockedDate : dayOf(max);
    const old = side && range[side];
    return (
      <Fragment>
        <RangeCalendar
          key={view.turn}
          months={view.months}
          defaultMonth={view.defaultMonth}
          {...props}
          {...{ minDays, maxDays, isDateDisabled, acrossDisabled, disabled, readOnly }}
          ref={ref}
          // On a phone the popup is a little wider than a month.
          className={cn("mx-auto", className)}
          min={from}
          max={to}
          value={open}
          marks={
            old
              ? (date) => {
                  const own = marks?.(date) ?? [];
                  const was = { tone: "brand", label: words[`${side}Date`] } satisfies CalendarMark;
                  return date === old ? [was, ...[own].flat()] : own;
                }
              : marks
          }
          onDraftChange={(draft) => {
            const pressed = draft?.start;
            // `null` says that it is over: whole, which onValueChange tells, or another value.
            if (!pressed) return;
            choose({ ...nothing, [next]: pressed });
          }}
          onValueChange={(range) => choose(range)}
        />
        {granularity === "minute" && <Times />}
      </Fragment>
    );
  },
);

function Times() {
  const { shared } = usePicker("DateRangePickerCalendar");
  const { times, setTimes, problem } = usePanel("DateRangePickerCalendar");
  const { words } = usePickerWords();
  const { disabled, readOnly, minuteStep, locked } = shared;
  return (
    <div data-slot="date-range-picker-times" className="grid grid-cols-2 gap-2 px-2 pb-1">
      {(["start", "end"] as const).map((side, i) => (
        <Field key={side}>
          <FieldLabel>{words[`${side}Time`]}</FieldLabel>
          <TimeField
            size="sm"
            minuteStep={minuteStep}
            disabled={disabled}
            readOnly={readOnly || locked === side}
            invalid={Boolean(problem)}
            value={times[i] ?? null}
            onValueChange={(time) => setTimes(i === 0 ? [time, times[1]] : [times[0], time])}
          />
        </Field>
      ))}
    </div>
  );
}

export interface DateRangePickerFooterOwnProps {
  /** Shows a button that empties the picker. Default `true`, and `false` when it is `required` or an end is locked. */
  showClear?: boolean | undefined;
}

export type DateRangePickerFooterProps = DateRangePickerFooterOwnProps &
  HTMLAttributes<HTMLDivElement>;

/**
 * The row below the calendar: the two dates, which are buttons to choose that end alone, the number of
 * days, clear, and where something has to be applied cancel and apply. Children stand between them.
 */
export const DateRangePickerFooter = forwardRef<HTMLDivElement, DateRangePickerFooterProps>(
  function DateRangePickerFooter({ showClear, className, children, ...props }, ref) {
    const { shared } = usePicker("DateRangePickerFooter");
    const { required, disabled, readOnly, locked, allowOpen } = shared;
    const panel = usePanel("DateRangePickerFooter");
    const { range, next, needsConfirm, choose, problem, isComplete } = panel;
    const { close } = useDatePopup();
    const { settings, words } = usePickerWords();
    const { locale } = settings;
    const isOff = disabled || readOnly;
    const isEmpty = !range.start && !range.end;
    return (
      <div
        ref={ref}
        data-slot="date-range-picker-footer"
        className={cn(panelFooterClasses, className)}
        {...props}
      >
        <span
          data-slot="date-range-picker-ends"
          className="me-auto flex min-w-0 flex-wrap items-center gap-1 text-sm"
        >
          {(["start", "end"] as const).map((side) => {
            const date = range[side];
            const text = date ? formatDate(date, { locale }) : words.noDate;
            return (
              <Fragment key={side}>
                {side === "end" && (
                  <span
                    aria-hidden="true"
                    data-slot="date-range-picker-dash"
                    className="text-muted-foreground"
                  >
                    –
                  </span>
                )}
                <button
                  type="button"
                  data-slot="date-range-picker-end"
                  aria-label={`${words[`${side}Date`]}, ${text}`}
                  aria-pressed={!isOff && next === side}
                  disabled={isOff || locked === side}
                  onClick={() => panel.chooseSide(side)}
                  className={cn(
                    "min-h-8 cursor-(--glowyx-cursor-action,pointer) rounded-md border border-transparent px-2 tabular-nums",
                    "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
                    "hover:border-input aria-pressed:border-primary aria-pressed:bg-background",
                    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                    "disabled:pointer-events-none forced-colors:aria-pressed:border-[Highlight] forced-colors:aria-pressed:border-2",
                    date ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {/* On a page that runs the other way "24 Dec 2026" would begin with its month. */}
                  <bdi data-slot="date-range-picker-date">{text}</bdi>
                </button>
              </Fragment>
            );
          })}
          <bdi
            data-slot="date-range-picker-length"
            role={problem ? "alert" : undefined}
            className={cn("px-1", problem ? "text-destructive" : "text-muted-foreground")}
          >
            {problem ??
              (range.start &&
                range.end &&
                countText(countRange({ start: range.start, end: range.end }), "day", locale))}
          </bdi>
        </span>
        <span
          data-slot="date-range-picker-actions"
          className="flex grow flex-wrap items-center justify-end gap-1"
        >
          {allowOpen && range.start && range.end && locked !== "end" && !isOff && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => choose({ start: range.start, end: null }, true)}
            >
              {words.noEnd}
            </Button>
          )}
          {(showClear ?? (!required && !locked)) && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isOff || isEmpty}
              // It is off once it is pressed, and must not drop the focus out of the popup.
              focusableWhenDisabled
              onClick={() => choose(nothing, true)}
            >
              {words.clear}
            </Button>
          )}
          {children}
          {needsConfirm && (
            <span data-slot="date-range-picker-confirm" className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={close}>
                {words.cancel}
              </Button>
              <Button
                size="sm"
                disabled={isOff || !isComplete}
                focusableWhenDisabled
                onClick={panel.apply}
              >
                {words.apply}
              </Button>
            </span>
          )}
        </span>
      </div>
    );
  },
);
