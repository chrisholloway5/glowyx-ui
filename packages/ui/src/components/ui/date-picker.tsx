"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useState,
} from "react";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { type FieldGroupList, useFieldGroup } from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { type FormatDateOptions, formatDate } from "../../lib/date-format.js";
import { DatePresetsLinkContext } from "../../lib/date-presets-link.js";
import { countText } from "../../lib/date-range-text.js";
import { clampDate, type DateMatcher, matchesDate, type PlainDate } from "../../lib/date-utils.js";
import { Button } from "./button.js";
import { Calendar, type CalendarProps } from "./calendar.js";
import { DateField, type DateFieldProps } from "./date-field.js";
import {
  DatePopup,
  DatePopupButton,
  DatePopupContent,
  DatePopupTrigger,
  openFrameClasses,
  useDatePopup,
  useDatePopupFrame,
} from "./date-picker-parts.js";
import type { FieldTriggerOwnProps, FieldTriggerProps } from "./field-trigger.js";
import type { PopoverContentProps, PopoverProps } from "./popover.js";

export interface DatePickerLabels extends DateLabels {
  /** The popup's name with `multiple`. Default "Choose dates". */
  chooseDates: string;
  /** Several days on the button. Default "3 days: 4 Dec, 7 Dec, and 9 Dec". Both are written already. */
  several: (count: string, days: string) => string;
  /** What stands for the days there is no room for. Default "5 more". */
  more: (count: string) => string;
  /** What a form says of a day that can't be chosen any more. Default "This day isn't available. Choose another." */
  outOfRange: string;
}

const english = {
  chooseDates: "Choose dates",
  several: (count, days) => `${count}: ${days}`,
  more: (count) => `${count} more`,
  outOfRange: "This day isn't available. Choose another.",
} satisfies Partial<DatePickerLabels>;

interface DatePickerBaseProps
  extends Pick<DateSettings, "locale" | "timeZone" | "weekStartsOn" | "now"> {
  /** Whether the calendar is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it starts open, when you don't. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. `details` has the reason, and `cancel()`. */
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** The first day allowed. An earlier one can be typed and is then wrong. */
  min?: PlainDate | null | undefined;
  /** The last day allowed. */
  max?: PlainDate | null | undefined;
  /** Days that can't be chosen: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** Closes the calendar once a day is chosen. Default `true`, and `false` with `multiple` or `needsConfirm`. */
  closeOnSelect?: boolean | undefined;
  /** What is chosen in the calendar counts only once "Apply" is pressed. Default `false`. */
  needsConfirm?: boolean | undefined;
  /** The name the day is submitted under, or each of several. */
  name?: string | undefined;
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
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof DatePickerLabels]?: DatePickerLabels[Name] | undefined } | undefined;
  /** A DatePickerField or a DatePickerTrigger, and a DatePickerContent. */
  children?: ReactNode | undefined;
}

export interface DatePickerSingleProps extends DatePickerBaseProps {
  /** Several days can be chosen, and the value is a list. Goes with a DatePickerTrigger. Default `false`. */
  multiple?: false | undefined;
  /** The day, such as "2026-12-24", when you keep it yourself. `null` is none. */
  value?: PlainDate | null | undefined;
  /** The day at the start, and after a reset of the form. Default none. */
  defaultValue?: PlainDate | null | undefined;
  /** Runs with the day that was typed or chosen, and with `null` when the picker is emptied. */
  onValueChange?: ((value: PlainDate | null) => void) | undefined;
  /** With `multiple`: how many days can be chosen at most. */
  maxSelected?: never | undefined;
}

export interface DatePickerMultipleProps extends DatePickerBaseProps {
  /** Several days can be chosen, and the value is a list. Goes with a DatePickerTrigger. Default `false`. */
  multiple: true;
  /** The days, when you keep them yourself. */
  value?: readonly PlainDate[] | undefined;
  /** The days at the start, and after a reset of the form. Default none. */
  defaultValue?: readonly PlainDate[] | undefined;
  /** Runs with all chosen days, in order of date. */
  onValueChange?: ((value: PlainDate[]) => void) | undefined;
  /** How many days can be chosen at most. */
  maxSelected?: number | undefined;
}

export type DatePickerProps = DatePickerSingleProps | DatePickerMultipleProps;

interface DatePickerContextValue
  extends Pick<
    DatePickerBaseProps,
    | "min"
    | "max"
    | "isDateDisabled"
    | "name"
    | "form"
    | "required"
    | "disabled"
    | "readOnly"
    | "invalid"
  > {
  days: readonly PlainDate[];
  commit: (days: readonly PlainDate[]) => void;
  multiple: boolean;
  maxSelected: number | undefined;
  needsConfirm: boolean;
  closeOnSelect: boolean;
}

/** In order of date, each day once. */
const daysOf = (value: PlainDate | readonly PlainDate[] | null): readonly PlainDate[] =>
  typeof value === "string" ? (value ? [value] : []) : [...new Set(value ?? [])].sort();

const isSame = (a: readonly PlainDate[], b: readonly PlainDate[]) => String(a) === String(b);

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

function useDatePicker(part: string): DatePickerContextValue {
  const picker = useContext(DatePickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a DatePicker.`);
  return picker;
}

function usePickerWords() {
  const settings = useDateSettings();
  const words = { ...english, ...(settings.labels as DateLabels & Partial<DatePickerLabels>) };
  return { settings, words };
}

/** Holds the day and whether the calendar is open. It draws nothing itself. */
export function DatePicker(props: DatePickerProps) {
  const { value, defaultValue = null, onValueChange, multiple = false, maxSelected } = props;
  const { min, max, isDateDisabled, name, form, required, disabled, readOnly, invalid } = props;
  const { needsConfirm = false, closeOnSelect = !multiple && !needsConfirm } = props;
  const { locale, timeZone, weekStartsOn, now, labels, open, defaultOpen, onOpenChange } = props;
  const { key: resets, ref: resetRef } = useFormReset<HTMLElement>();
  const [days, setDays] = useResetValue(
    resets,
    value === undefined ? undefined : daysOf(value),
    daysOf(defaultValue),
    isSame,
  );

  const commit = (next: readonly PlainDate[]) => {
    if (isSame(next, days)) return;
    setDays(next);
    (onValueChange as ((value: PlainDate | PlainDate[] | null) => void) | undefined)?.(
      multiple ? [...next] : (next[0] ?? null),
    );
  };
  const control = { name, form, required, disabled, readOnly, invalid };
  return (
    <DateSettingsProvider
      locale={locale}
      timeZone={timeZone}
      weekStartsOn={weekStartsOn}
      now={now}
      labels={labels}
    >
      <DatePopup
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        resetRef={resetRef}
        resets={resets}
        disabled={disabled}
      >
        <DatePickerContext.Provider
          value={{
            ...{ days, commit, multiple, maxSelected, needsConfirm, closeOnSelect },
            ...{ min, max, isDateDisabled, ...control },
          }}
        >
          {props.children}
        </DatePickerContext.Provider>
      </DatePopup>
    </DateSettingsProvider>
  );
}

type OwnedByPicker = keyof DatePickerSingleProps | "suffix";

export type DatePickerFieldProps = Omit<
  DateFieldProps,
  OwnedByPicker | "granularity" | "minuteStep" | "hourCycle"
>;

/**
 * A field to type the day in, with a button for the calendar at its end. It takes DateField's props
 * but for the value and what DatePicker says already.
 */
export const DatePickerField = forwardRef<HTMLDivElement, DatePickerFieldProps>(
  function DatePickerField(
    { className, onKeyDown, onFocusCapture, onBlur, ...props },
    forwardedRef,
  ) {
    const picker = useDatePicker("DatePickerField");
    const { days, commit, multiple, min, max, isDateDisabled } = picker;
    const { name, form, required, disabled, readOnly, invalid } = picker;
    const { settings, words } = usePickerWords();
    const frame = useDatePopupFrame();
    const ref = useMergedRefs<HTMLDivElement>(frame.ref, forwardedRef);
    if (multiple) {
      throw new Error(
        "Glowyx UI: DatePickerField holds one day. With `multiple`, take a DatePickerTrigger.",
      );
    }
    const [day = null] = days;
    return (
      <DateField
        {...props}
        {...{ min, max, isDateDisabled, name, form, required, disabled, readOnly, invalid }}
        ref={ref}
        value={day}
        onValueChange={(next) => commit(daysOf(next))}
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
        suffix={
          <DatePopupButton
            data-slot="date-picker-button"
            size={props.size}
            disabled={disabled}
            aria-label={
              day
                ? words.changeDate(formatDate(day, { locale: settings.locale, dateStyle: "full" }))
                : words.chooseDate
            }
            suppressHydrationWarning
          />
        }
      />
    );
  },
);

export interface DatePickerTriggerOwnProps
  extends Omit<
    FieldTriggerOwnProps,
    "showClear" | "onClear" | "clearLabel" | "popup" | "required" | "readOnly" | "invalid"
  > {
  /** How the day is written: "24/12/2026", "24 Dec 2026", "24 December 2026", or with its weekday. Default `"medium"`. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** How many of several days are named. The rest are counted. Default `3`. */
  limit?: number | undefined;
  /** Shows a button that empties the picker. Default `false`. */
  clearable?: boolean | undefined;
  /** Writes the chosen days your own way. It isn't called while there is none. */
  children?: ((days: readonly PlainDate[]) => ReactNode) | undefined;
}

export type DatePickerTriggerProps = DatePickerTriggerOwnProps &
  Omit<FieldTriggerProps, keyof FieldTriggerOwnProps | "children" | "disabled">;

/** A field that is all button and shows the day, for where nobody types. */
export const DatePickerTrigger = forwardRef<HTMLButtonElement, DatePickerTriggerProps>(
  function DatePickerTrigger(
    { dateStyle = "medium", limit = 3, placeholder, children, ...props },
    ref,
  ) {
    const picker = useDatePicker("DatePickerTrigger");
    const { days, commit, multiple, min, max, isDateDisabled } = picker;
    const { name, form, required, disabled, readOnly, invalid } = picker;
    const { settings, words } = usePickerWords();
    const { locale } = settings;
    const label = multiple ? words.chooseDates : words.chooseDate;
    const group = useFieldGroup({
      value: days,
      // One name for all: that is what several values of one control have in a form.
      name: name as unknown as readonly string[] | undefined,
      ...{ form, required, disabled, readOnly, invalid },
      // Of several, days gone by may stay.
      message: ([day]: FieldGroupList) =>
        !multiple && day && (clampDate(day, min, max) !== day || matchesDate(day, isDateDisabled))
          ? words.outOfRange
          : undefined,
    });

    const write = () => {
      const [first] = days;
      if (!first) return null;
      if (children) return children(days);
      if (days.length === 1) return formatDate(first, { locale, dateStyle });
      const isOneYear = days.every((day) => day.slice(0, 4) === first.slice(0, 4));
      const named = days.length > limit + 1 ? days.slice(0, limit) : days;
      const rest = days.length - named.length;
      const list = named.map((day) =>
        formatDate(day, {
          locale,
          ...(isOneYear ? { parts: { day: "numeric", month: "short" } } : { dateStyle }),
        }),
      );
      if (rest > 0) list.push(words.more(new Intl.NumberFormat(locale).format(rest)));
      return words.several(
        countText(days.length, "day", locale),
        new Intl.ListFormat(locale as string, { type: "conjunction" }).format(list),
      );
    };

    return (
      <DatePopupTrigger
        data-slot="date-picker-trigger"
        {...props}
        ref={ref}
        group={group}
        text={write()}
        label={label}
        placeholder={placeholder ?? label}
        required={required}
        readOnly={readOnly}
        clearLabel={words.clear}
        onClear={() => commit([])}
      />
    );
  },
);

interface PanelContextValue {
  /** What the calendar shows as chosen: with `needsConfirm`, it doesn't count yet. */
  shown: readonly PlainDate[];
  choose: (days: readonly PlainDate[]) => void;
  apply: () => void;
  cancel: () => void;
}

const PanelContext = createContext<PanelContextValue | null>(null);

function usePanel(part: string): PanelContextValue {
  const panel = useContext(PanelContext);
  if (!panel) throw new Error(`Glowyx UI: ${part} must be inside a DatePickerContent.`);
  return panel;
}

/** What is chosen lives here while the popup is open, so closing it drops what wasn't applied. */
function DatePickerPanel({ children }: { children: ReactNode }) {
  const picker = useDatePicker("DatePickerContent");
  const { days, commit, multiple, maxSelected = Number.POSITIVE_INFINITY } = picker;
  const { needsConfirm, closeOnSelect, min, max, disabled, readOnly } = picker;
  const { close, isByArrow } = useDatePopup();
  const [draft, setDraft] = useState<{
    days: readonly PlainDate[];
    of: readonly PlainDate[];
  } | null>(null);
  // Another value, such as a typed one, makes it out of date.
  const shown = draft && isSame(draft.of, days) ? draft.days : days;
  const choose = (next: readonly PlainDate[]) => {
    if (needsConfirm) setDraft({ days: next, of: days });
    else commit(next);
    if (closeOnSelect && !needsConfirm && !isByArrow.current) close();
  };

  const [first] = shown;
  return (
    <PanelContext.Provider
      value={{
        shown,
        choose,
        apply: () => {
          commit(shown);
          close();
        },
        cancel: close,
      }}
    >
      <DatePresetsLinkContext.Provider
        value={{
          value: first && !multiple ? { start: first, end: first } : null,
          onValueChange: ({ start, end }) => {
            const next = daysOf([...(multiple ? shown : []), ...daysOf(start ?? end)]);
            if (next.length <= maxSelected) choose(next);
          },
          min: min ?? undefined,
          max: max ?? undefined,
          disabled,
          readOnly,
        }}
      >
        {children}
      </DatePresetsLinkContext.Provider>
    </PanelContext.Provider>
  );
}

export type DatePickerContentProps = PopoverContentProps;

/**
 * The popup. Without children it is a DatePickerCalendar, and a DatePickerFooter with `needsConfirm`.
 * It takes PopoverContent's props.
 */
export const DatePickerContent = forwardRef<HTMLDivElement, DatePickerContentProps>(
  function DatePickerContent({ children, ...props }, ref) {
    const { multiple, needsConfirm } = useDatePicker("DatePickerContent");
    const { words } = usePickerWords();
    return (
      <DatePopupContent
        ref={ref}
        data-slot="date-picker-content"
        label={multiple ? words.chooseDates : words.chooseDate}
        {...props}
      >
        <DatePickerPanel>
          {children ?? (
            <>
              <DatePickerCalendar />
              {needsConfirm && <DatePickerFooter />}
            </>
          )}
        </DatePickerPanel>
      </DatePopupContent>
    );
  },
);

export type DatePickerCalendarProps = Omit<CalendarProps, keyof DatePickerSingleProps>;

/** The calendar in the popup. It takes Calendar's props but for the value and the limits. */
export const DatePickerCalendar = forwardRef<HTMLDivElement, DatePickerCalendarProps>(
  function DatePickerCalendar(props, ref) {
    const picker = useDatePicker("DatePickerCalendar");
    const { multiple, maxSelected, min, max, isDateDisabled, disabled, readOnly } = picker;
    const { shown, choose } = usePanel("DatePickerCalendar");
    const shared = { ...props, min, max, isDateDisabled, disabled, readOnly, ref };
    return multiple ? (
      <Calendar
        {...shared}
        multiple
        maxSelected={maxSelected}
        value={shown}
        onValueChange={choose}
      />
    ) : (
      <Calendar
        {...shared}
        value={shown[0] ?? null}
        // A press on the chosen day says "this one", and not "none".
        onValueChange={(day) => choose(day ? [day] : shown)}
      />
    );
  },
);

export interface DatePickerFooterOwnProps {
  /** Shows a button that chooses today, beside the others with `multiple`. Default `true`, and `false` with `multiple`. */
  showToday?: boolean | undefined;
  /** Shows a button that empties the picker. Default `true`, and `false` when it is `required`. */
  showClear?: boolean | undefined;
}

export type DatePickerFooterProps = DatePickerFooterOwnProps & HTMLAttributes<HTMLDivElement>;

/**
 * The row below the calendar: today, clear, and with `needsConfirm` cancel and apply. Children stand
 * between them.
 */
export const DatePickerFooter = forwardRef<HTMLDivElement, DatePickerFooterProps>(
  function DatePickerFooter({ showToday, showClear, className, children, ...props }, ref) {
    const picker = useDatePicker("DatePickerFooter");
    const { multiple, needsConfirm, required, disabled, readOnly, min, max } = picker;
    const { maxSelected = Number.POSITIVE_INFINITY } = picker;
    const { shown, choose, apply, cancel } = usePanel("DatePickerFooter");
    const { settings, words } = usePickerWords();
    const today = useToday({ timeZone: settings.timeZone, now: settings.now });
    const isLocked = disabled || readOnly;
    // Several days keep the others.
    const withToday = today ? daysOf(multiple ? [...shown, today] : today) : shown;
    const isTodayOff =
      !today ||
      withToday.length > maxSelected ||
      clampDate(today, min, max) !== today ||
      matchesDate(today, picker.isDateDisabled) ||
      isLocked;
    return (
      <div
        ref={ref}
        data-slot="date-picker-footer"
        className={cn(
          "-mx-2 -mb-2 flex flex-wrap items-center gap-1 border-border border-t p-2",
          // On a low screen the calendar scrolls, and Apply stays in reach.
          "sticky -bottom-2 z-10 bg-popover",
          className,
        )}
        {...props}
      >
        {(showToday ?? !multiple) && (
          <Button variant="ghost" size="sm" disabled={isTodayOff} onClick={() => choose(withToday)}>
            {words.today}
          </Button>
        )}
        {(showClear ?? !required) && (
          <Button
            variant="ghost"
            size="sm"
            disabled={isLocked || shown.length === 0}
            // It is off once it is pressed, and must not drop the focus out of the popup.
            focusableWhenDisabled
            onClick={() => choose([])}
          >
            {words.clear}
          </Button>
        )}
        {children}
        {needsConfirm && (
          <span data-slot="date-picker-confirm" className="ms-auto flex gap-1">
            <Button variant="ghost" size="sm" onClick={cancel}>
              {words.cancel}
            </Button>
            <Button size="sm" disabled={isLocked} onClick={apply}>
              {words.apply}
            </Button>
          </span>
        )}
      </div>
    );
  },
);
