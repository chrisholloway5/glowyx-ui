"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { PopoverRootActions } from "@base-ui/react/popover";
import { cn } from "cn";
import { CalendarIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import {
  FieldGroupInput,
  type FieldGroupList,
  useFieldGroup,
} from "../../hooks/use-field-group.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { formatDateRange, weekdayNames } from "../../lib/date-format.js";
import { periodRange } from "../../lib/date-periods.js";
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  type DateRange,
  daysOfMonth,
  isPlainDate,
  monthOf,
  type PlainDate,
  type PlainMonth,
  type PlainWeek,
  startOfWeek,
  weekOf,
} from "../../lib/date-utils.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  CalendarFrame,
  type CalendarFrameOwnProps,
  CalendarHeader,
  type UseCalendarMonthsOptions,
  useCalendarMonths,
} from "./calendar-parts.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";

/** A week with its first and its last day. */
export interface WeekPickerDates {
  start: PlainDate;
  end: PlainDate;
}

/** What `getWeekDescription` hears of a week. */
export interface WeekPickerWeek extends WeekPickerDates {
  /** The number of the week, and the year it belongs to: 1 January 2027 is in week 53 of 2026. */
  week: number;
  year: number;
}

export interface WeekPickerLabels extends DateLabels {
  /** A week in words. Default "Week 52, 21–27 December 2026". */
  weekDates: (week: number, dates: string) => string;
  /** The head of the column with the numbers. Default "Week". */
  weekColumn: string;
  /** Said of the week that today is in. Default "this week". */
  thisWeek: string;
  /** The button of an empty Week Picker, and the name of its calendar. Default "Choose a week". */
  chooseWeek: string;
  /** What a form says of a week that can't be chosen any more. Default "This week isn't available. Choose another." */
  outOfRange: string;
}

const english = {
  weekColumn: "Week",
  thisWeek: "this week",
  chooseWeek: "Choose a week",
  outOfRange: "This week isn't available. Choose another.",
} satisfies Partial<WeekPickerLabels>;

type MonthOptions = Pick<
  UseCalendarMonthsOptions,
  | "month"
  | "defaultMonth"
  | "onMonthChange"
  | "step"
  | "min"
  | "max"
  | "today"
  | "now"
  | "locale"
  | "timeZone"
  | "disabled"
  | "readOnly"
>;

interface WeekBaseProps
  extends MonthOptions,
    Pick<CalendarFrameOwnProps, "size" | "caption" | "footer"> {
  /** Lets weeks be chosen that lie half outside `min` and `max`. Default `true`. */
  allowPartial?: boolean | undefined;
  /** One short line under a week, such as the hours booked in it. It is said behind its name as well. */
  getWeekDescription?: ((week: WeekPickerWeek) => string | undefined) | undefined;
  /** Puts the number of each week before it. Default: with ISO weeks. */
  showWeekNumbers?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Refuses an empty value when its form is sent. Default `false`. */
  required?: boolean | undefined;
  /** Marks it as wrong, whatever is chosen. */
  invalid?: boolean | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof WeekPickerLabels]?: WeekPickerLabels[Name] | undefined } | undefined;
}

export interface WeekIsoProps extends WeekBaseProps {
  /**
   * `"iso"` counts weeks from Monday to Sunday, in every language, and the value is a text.
   * `"locale"` takes the reader's own weeks, and the value is `{ start, end }`. Default `"iso"`.
   */
  numbering?: "iso" | undefined;
  /** The chosen week, such as "2026-W52", when you keep it yourself. `null` is none. */
  value?: PlainWeek | null | undefined;
  /** The week at the start, and after a reset of the form. Default none. */
  defaultValue?: PlainWeek | null | undefined;
  /** Runs with the week that was pressed, and with `null` when it was taken out. */
  onValueChange?: ((value: PlainWeek | null) => void) | undefined;
  /** The name the week is submitted under. */
  name?: string | undefined;
  /** With `numbering="locale"`: the names the first and the last day are submitted under. */
  names?: never | undefined;
  /** With `numbering="locale"`: the first day of a week, 0 (Sunday) to 6. Default: the locale's. */
  weekStartsOn?: never | undefined;
}

export interface WeekLocaleProps extends WeekBaseProps {
  /**
   * `"iso"` counts weeks from Monday to Sunday, in every language, and the value is a text.
   * `"locale"` takes the reader's own weeks, and the value is `{ start, end }`. Default `"iso"`.
   */
  numbering: "locale";
  /** The chosen week, when you keep it yourself. It is the week that `start` is in. `null` is none. */
  value?: DateRange | null | undefined;
  /** The week at the start, and after a reset of the form. Default none. */
  defaultValue?: DateRange | null | undefined;
  /** Runs with the week that was pressed, and with `null` when it was taken out. */
  onValueChange?: ((value: WeekPickerDates | null) => void) | undefined;
  /** The name the week is submitted under. */
  name?: never | undefined;
  /** With `numbering="locale"`: the names the first and the last day are submitted under. */
  names?: readonly [start: string, end: string] | undefined;
  /** With `numbering="locale"`: the first day of a week, 0 (Sunday) to 6. Default: the locale's. */
  weekStartsOn?: UseCalendarMonthsOptions["weekStartsOn"] | undefined;
}

export type WeekCalendarOwnProps = WeekIsoProps | WeekLocaleProps;

type DivProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  keyof WeekIsoProps | "defaultValue" | "onChange"
>;

export type WeekCalendarProps = WeekCalendarOwnProps & DivProps;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.error(`Glowyx UI: ${message}`);
}

const pad = (value: number, length: number) => String(value).padStart(length, "0");

/**
 * The first day of a week, or `null` when the value names none. An ISO week is a text of its own: a
 * day in its place would be shown as a week, and sent as a day.
 */
function startOf(
  value: string | null | undefined,
  isIso: boolean,
  weekStartsOn: number,
): PlainDate | null {
  if (!value) return null;
  if (!isIso && isPlainDate(value)) return startOfWeek(value, weekStartsOn);
  try {
    if (isIso && /^\d{4}-W\d\d$/.test(value)) return periodRange(value).start;
  } catch {
    // Most years have no week 53. The one after it would be a guess.
  }
  warn(`${JSON.stringify(value)} is no week, so the Week Picker is empty.`);
  return null;
}

/** The value, the words and the rules, which the calendar and the picker have in common. */
function useWeeks(props: WeekCalendarOwnProps) {
  const { numbering = "iso", min, max, allowPartial = true, readOnly } = props;
  const isIso = numbering === "iso";
  const settings = useDateSettings({
    locale: props.locale,
    weekStartsOn: isIso ? 1 : props.weekStartsOn,
    labels: props.labels,
  });
  const { locale, weekStartsOn } = settings;
  const words = {
    ...english,
    // From what stands around it too: a provider hands on words that only this piece knows.
    ...(settings.labels as DateLabels & Partial<WeekPickerLabels>),
  };
  const { showWeekNumbers = isIso } = props;

  const weekFrom = (start: PlainDate): WeekPickerWeek => ({
    start,
    end: addDays(start, 6),
    ...weekOf(start, { weekStartsOn, minimalDays: weekStartsOn === 1 ? 4 : 1 }),
  });
  /** The value as the form has it: one text, or the two ends. */
  const textsOf = (value: string | DateRange | null): FieldGroupList => {
    const text = typeof value === "string" ? value : value?.start;
    const start = startOf(text, isIso, weekStartsOn);
    if (!text || !start) return [];
    // An end may still be missing. The week that is shown has one.
    return typeof value === "string" ? [text] : [text, value?.end ?? addDays(start, 6)];
  };
  const canChoose = ({ start, end }: WeekPickerDates) =>
    allowPartial
      ? !(min && end < min) && !(max && start > max)
      : !(min && start < min) && !(max && end > max);

  const group = useFieldGroup({
    value: props.value === undefined ? undefined : textsOf(props.value),
    defaultValue: textsOf(props.defaultValue ?? null),
    // One name for one text, which a Field can give as well.
    name: (isIso ? props.name : props.names) as readonly string[] | undefined,
    required: props.required,
    disabled: props.disabled,
    readOnly,
    invalid: props.invalid,
    form: props.form,
    message: ([first]: FieldGroupList) => {
      const start = startOf(first, isIso, weekStartsOn);
      return start && !canChoose(weekFrom(start)) ? words.outOfRange : undefined;
    },
  });
  const start = startOf(group.value[0], isIso, weekStartsOn);

  const choose = (next: PlainDate | null) => {
    if (next === start || readOnly || group.disabled) return;
    const chosen = next && weekFrom(next);
    const value =
      chosen &&
      (isIso
        ? `${pad(chosen.year, 4)}-W${pad(chosen.week, 2)}`
        : { start: chosen.start, end: chosen.end });
    group.setValue(textsOf(value));
    (props.onValueChange as ((value: string | WeekPickerDates | null) => void) | undefined)?.(
      value,
    );
  };

  const nameOf = (week: WeekPickerWeek) => {
    const dates = formatDateRange(week, { locale, dateStyle: "long" });
    if (!showWeekNumbers) return dates;
    return words.weekDates?.(week.week, dates) ?? `${words.week(week.week)}, ${dates}`;
  };

  return {
    group,
    start,
    choose,
    canChoose,
    weekFrom,
    nameOf,
    words,
    locale,
    weekStartsOn,
    showWeekNumbers,
  };
}

type Weeks = ReturnType<typeof useWeeks>;

const gridClasses = { with: "grid grid-cols-8", without: "grid grid-cols-7" };

// The one button of a week lies over the whole row, so any of its days can be pressed.
const weekButton = [
  "flex size-full cursor-(--glowyx-cursor-action,pointer) items-center justify-center border-0 bg-transparent p-0 text-muted-foreground tabular-nums [font:inherit] text-[length:min(0.75rem,6cqi)]",
  "after:absolute after:inset-0 after:rounded-(--glowyx-week-picker-week-radius,--theme(--radius-md)) after:content-['']",
  "focus-visible:outline-hidden",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-readonly:cursor-default",
].join(" ");

// The ring goes around all that a press would choose.
const weekClasses = [
  "group/week relative isolate mt-1 content-stretch rounded-(--glowyx-week-picker-week-radius,--theme(--radius-md))",
  "has-focus-visible:z-10 has-focus-visible:ring-(length:--glowyx-ring-width,3px) has-focus-visible:ring-ring has-focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-focus-visible:ring-offset-background",
  "forced-colors:has-focus-visible:outline-2 forced-colors:has-focus-visible:outline-offset-2",
].join(" ");

const barClasses = [
  "pointer-events-none absolute inset-y-0.5 end-0 -z-10 rounded-(--glowyx-week-picker-week-radius,--theme(--radius-md))",
  "transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
].join(" ");

const chosenBar = [
  "bg-(--glowyx-week-picker-fill,--theme(--color-primary)) [print-color-adjust:exact]",
  "shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--glowyx-week-picker-fill,--theme(--color-primary))_calc(var(--glow-dark,0)*75%),transparent)]",
  "forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none",
].join(" ");

interface WeekMonthProps extends Omit<DivProps, "children"> {
  weeks: Weeks;
  options: WeekCalendarOwnProps;
  /** Runs with the first day of the week that was pressed. */
  onPress: (start: PlainDate) => void;
}

/** The month with its weeks as rows. */
const WeekMonth = forwardRef<HTMLDivElement, WeekMonthProps>(function WeekMonth(
  { weeks, options, onPress, className, ...props },
  ref,
) {
  const { month, defaultMonth, onMonthChange, step, min, max, today, now, timeZone } = options;
  const { getWeekDescription, size, caption, footer, readOnly = false } = options;
  const { start: chosen, words, locale, weekStartsOn, showWeekNumbers } = weeks;
  const { disabled } = weeks.group;

  // A week over two months is shown where it was pressed. From outside, it is that of most of its days.
  const [pressed, setPressed] = useState<{ start: PlainDate; day: PlainDate } | null>(null);
  const middle = chosen && clampDate(addDays(chosen, 3), min, max);
  const calendar = useCalendarMonths({
    month,
    defaultMonth,
    onMonthChange,
    step,
    min,
    max,
    today,
    now,
    timeZone,
    locale,
    weekStartsOn,
    labels: options.labels,
    disabled,
    readOnly,
    selected: chosen && pressed?.start === chosen ? pressed.day : middle,
  });
  const shown = calendar.months[0];

  const daysFrom = (start: PlainDate) => Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const isInside = (date: PlainDate) => clampDate(date, min, max) === date;
  /** The day that stands for a week while a month is shown: its first one there. */
  const dayOf = (days: readonly PlainDate[], month: PlainMonth | undefined) => {
    const own = days.filter((date) => monthOf(date) === month);
    return own.find(isInside) ?? own[0];
  };

  const goTo = (target: PlainDate, month: PlainMonth | undefined) => {
    let start = startOfWeek(target, weekStartsOn);
    if (max && start > max) start = startOfWeek(max, weekStartsOn);
    if (min && addDays(start, 6) < min) start = startOfWeek(min, weekStartsOn);
    const inside = daysFrom(start).filter(isInside);
    const day = inside.find((date) => monthOf(date) === month) ?? inside[0];
    if (day) calendar.focusDay(day);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, start: PlainDate, day: PlainDate) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !shown) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const byWeeks = (weeks: number) => () => goTo(addDays(start, weeks * 7), shown);
    const byMonths = (months: number) => () => {
      const to = event.shiftKey ? addYears(day, months) : addMonths(day, months);
      goTo(to, monthOf(to));
    };
    const inMonth = daysOfMonth(shown);
    const moves: Record<string, () => void> = {
      ArrowUp: byWeeks(-1),
      ArrowDown: byWeeks(1),
      // The days don't matter, and a key that does nothing feels broken.
      ArrowLeft: byWeeks(isRtl ? 1 : -1),
      ArrowRight: byWeeks(isRtl ? -1 : 1),
      Home: () => goTo(inMonth[0] as PlainDate, shown),
      End: () => goTo(inMonth.at(-1) as PlainDate, shown),
      PageUp: byMonths(-1),
      PageDown: byMonths(1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  const heads = useMemo(() => {
    const short = weekdayNames(locale, "short", weekStartsOn);
    const isLong = short.some((name) => name.length > 4);
    return isLong ? weekdayNames(locale, "narrow", weekStartsOn) : short;
  }, [locale, weekStartsOn]);
  const names = useMemo(() => weekdayNames(locale, "long", weekStartsOn), [locale, weekStartsOn]);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const columns = showWeekNumbers ? gridClasses.with : gridClasses.without;
  const rowHeight = getWeekDescription
    ? "h-[calc(var(--glowyx-calendar-day)+1rem)]"
    : "h-(--glowyx-calendar-day)";

  return (
    <CalendarFrame
      ref={ref}
      data-slot="week-calendar"
      {...props}
      calendar={calendar}
      size={size}
      caption={caption}
      footer={footer}
      className={cn(
        "data-invalid:rounded-md data-invalid:outline data-invalid:outline-destructive data-invalid:outline-offset-4 forced-colors:data-invalid:outline-2 forced-colors:data-invalid:outline-dashed",
        className,
      )}
    >
      <CalendarHeader />
      <div
        data-slot="week-calendar-body"
        className={cn(
          "@container max-w-full",
          showWeekNumbers
            ? "w-[calc(var(--glowyx-calendar-day)*8)]"
            : "w-[calc(var(--glowyx-calendar-day)*7)]",
          // As high as with six weeks, so that nothing below it moves.
          getWeekDescription
            ? "min-h-[calc((var(--glowyx-calendar-day)+1.25rem)*6+1.75rem)]"
            : "min-h-[calc((var(--glowyx-calendar-day)+0.25rem)*6+1.75rem)]",
        )}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a row that holds a button over all of it can't be a tr */}
        <div
          role="grid"
          data-slot="week-calendar-grid"
          aria-label={shown && calendar.monthLabel(shown)}
          aria-busy={shown ? undefined : true}
          aria-readonly={readOnly || undefined}
          aria-disabled={disabled || undefined}
          className="relative"
          suppressHydrationWarning
        >
          {/* A line between the numbers and the days. */}
          {showWeekNumbers && (
            <span
              aria-hidden="true"
              data-slot="week-calendar-line"
              className="pointer-events-none absolute inset-y-0 start-[12.5%] border-border border-s"
            />
          )}
          {/* biome-ignore lint/a11y/useSemanticElements: see above */}
          {/* biome-ignore lint/a11y/useFocusableInteractive: the button in a row has the focus */}
          <div
            role="row"
            data-slot="week-calendar-heads"
            className={cn(columns, "h-7 items-center")}
          >
            {showWeekNumbers && (
              // biome-ignore lint/a11y/useSemanticElements: see above
              // biome-ignore lint/a11y/useFocusableInteractive: see above
              <span role="columnheader" data-slot="week-calendar-corner" className="relative">
                <span data-slot="week-calendar-column" className="sr-only">
                  {words.weekColumn}
                </span>
              </span>
            )}
            {heads.map((head, day) => (
              // biome-ignore lint/a11y/useSemanticElements: see above
              // biome-ignore lint/a11y/useFocusableInteractive: see above
              <span
                key={names[day]}
                role="columnheader"
                aria-label={names[day]}
                data-slot="week-calendar-weekday"
                className="text-center text-[length:min(0.75rem,6cqi)] text-muted-foreground"
                suppressHydrationWarning
              >
                {head}
              </span>
            ))}
          </div>
          {shown &&
            calendar.weeksOf(shown).map((days) => {
              const week = weeks.weekFrom(days[0] as PlainDate);
              const { start } = week;
              const day = dayOf(days, shown) as PlainDate;
              const isChosen = start === chosen;
              const isOff = !weeks.canChoose(week);
              const isThis = Boolean(calendar.today && days.includes(calendar.today));
              const description = getWeekDescription?.(week);
              const isStop = Boolean(
                calendar.focusedDate &&
                  monthOf(calendar.focusedDate) === shown &&
                  days.includes(calendar.focusedDate),
              );
              return (
                // biome-ignore lint/a11y/useSemanticElements: see above
                // biome-ignore lint/a11y/useFocusableInteractive: see above
                <div
                  key={start}
                  role="row"
                  data-slot="week-calendar-week"
                  data-selected={isChosen ? "" : undefined}
                  data-unavailable={isOff ? "" : undefined}
                  aria-selected={isChosen}
                  aria-disabled={isOff || undefined}
                  className={cn(
                    columns,
                    rowHeight,
                    weekClasses,
                    getWeekDescription && "grid-rows-[1fr_1.125rem]",
                    isChosen
                      ? "text-primary-foreground forced-colors:text-[HighlightText]"
                      : "text-foreground",
                    (isOff || disabled) &&
                      "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
                  )}
                >
                  {/* biome-ignore lint/a11y/useSemanticElements: see above */}
                  {/* biome-ignore lint/a11y/useFocusableInteractive: see above */}
                  <span
                    role="gridcell"
                    data-slot="week-calendar-number"
                    className={showWeekNumbers ? "row-span-full" : "absolute inset-0"}
                  >
                    <button
                      type="button"
                      data-slot="week-calendar-button"
                      data-date={day}
                      data-readonly={readOnly ? "" : undefined}
                      disabled={disabled}
                      tabIndex={isStop ? 0 : -1}
                      // Not `disabled`: the keys walk over the week, so that one learns why it is off.
                      aria-disabled={isOff || undefined}
                      aria-label={[
                        weeks.nameOf(week),
                        isThis && words.thisWeek,
                        isChosen && words.selected,
                        description,
                        isOff && !description && words.unavailable,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      className={weekButton}
                      onFocus={calendar.getDayProps(day, shown).onFocus}
                      onKeyDown={(event) => onKeyDown(event, start, day)}
                      onClick={() => {
                        // Safari gives a pressed button no focus.
                        calendar.focusDay(day);
                        if (isOff || readOnly) return;
                        setPressed({ start, day });
                        onPress(start);
                      }}
                      suppressHydrationWarning
                    >
                      {showWeekNumbers && numbers.format(week.week)}
                    </button>
                  </span>
                  <span
                    aria-hidden="true"
                    data-slot="week-calendar-bar"
                    className={cn(
                      barClasses,
                      showWeekNumbers ? "start-[calc(12.5%+0.25rem)]" : "start-0",
                      isChosen
                        ? chosenBar
                        : !isOff &&
                            !disabled &&
                            !readOnly &&
                            "group-hover/week:bg-muted forced-colors:group-hover/week:outline-1",
                    )}
                  />
                  {days.map((date) => {
                    const {
                      today: isToday,
                      outside,
                      day: number,
                    } = calendar.getDayState(date, shown);
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: see above
                      // biome-ignore lint/a11y/useFocusableInteractive: see above
                      <span
                        key={date}
                        role="gridcell"
                        data-slot="week-calendar-day"
                        data-outside={outside ? "" : undefined}
                        data-today={isToday ? "" : undefined}
                        className={cn(
                          // Under the finger is the button of the week, and not the number.
                          "pointer-events-none relative flex items-center justify-center tabular-nums text-[length:min(1em,8cqi)]",
                          "forced-colors:forced-color-adjust-none",
                          !isChosen && outside && "text-muted-foreground",
                          isToday && "font-semibold",
                          isToday && !isChosen && "text-primary forced-colors:text-inherit",
                        )}
                        suppressHydrationWarning
                      >
                        {numbers.format(number)}
                        {isToday && (
                          <span
                            aria-hidden="true"
                            data-slot="week-calendar-today"
                            className="absolute start-1/2 bottom-1 size-1 -translate-x-1/2 rounded-full bg-current rtl:translate-x-1/2"
                          />
                        )}
                      </span>
                    );
                  })}
                  {getWeekDescription && (
                    <span
                      aria-hidden="true"
                      data-slot="week-calendar-description"
                      className={cn(
                        "col-span-7 truncate px-2 pb-1 text-center text-[length:min(0.6875rem,6cqi)] leading-none forced-colors:forced-color-adjust-none",
                        !isChosen && "text-muted-foreground",
                      )}
                    >
                      {description}
                    </span>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </CalendarFrame>
  );
});

/** What the pieces take for themselves. A Record, so that none can be forgotten. */
const ownProps: Record<keyof WeekIsoProps, true> = {
  ...{ numbering: true, value: true, defaultValue: true, onValueChange: true, name: true },
  ...{ names: true, weekStartsOn: true, allowPartial: true, getWeekDescription: true },
  ...{ showWeekNumbers: true, form: true, required: true, invalid: true, labels: true },
  ...{ size: true, caption: true, footer: true, month: true, defaultMonth: true },
  ...{ onMonthChange: true, step: true, min: true, max: true, today: true, now: true },
  ...{ locale: true, timeZone: true, disabled: true, readOnly: true },
};

/** What is about weeks, and what is for the element. */
function split(props: object): [options: WeekCalendarOwnProps, rest: DivProps] {
  const entries = Object.entries(props);
  return [
    Object.fromEntries(entries.filter(([name]) => name in ownProps)) as WeekCalendarOwnProps,
    Object.fromEntries(entries.filter(([name]) => !(name in ownProps))) as DivProps,
  ];
}

/** The one week that Tab reaches: a press on the label and a wrong value lead there. */
const stopIn = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>("[data-slot=week-calendar-button][tabindex='0']") ?? null;

/**
 * A month to pick a whole week from, by any of its days. Name it with an `aria-label`, or put it in a
 * Field. Every other prop goes to the frame.
 */
export const WeekCalendar = forwardRef<HTMLDivElement, WeekCalendarProps>(
  function WeekCalendar(props, ref) {
    const [options, { "aria-describedby": describedBy, ...rest }] = split(props);
    const weeks = useWeeks(options);
    const { rootProps, inputProps } = weeks.group;
    const frame = useRef<HTMLDivElement>(null);
    const focusRef = useMemo<RefObject<HTMLElement | null>>(
      () => ({
        get current() {
          return stopIn(frame.current);
        },
      }),
      [],
    );
    return (
      <WeekMonth
        ref={useMergedRefs(frame, ref)}
        {...mergeProps<"div">(rootProps, rest as ComponentPropsWithoutRef<"div">)}
        aria-describedby={
          [rootProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
        }
        weeks={weeks}
        options={{
          ...options,
          footer: (
            <>
              {options.footer}
              <FieldGroupInput {...inputProps} focusRef={focusRef} />
            </>
          ),
        }}
        // A second press takes the week out, unless one is needed.
        onPress={(start) => weeks.choose(start === weeks.start && !options.required ? null : start)}
      />
    );
  },
);

interface PickerContextValue {
  weeks: Weeks;
  options: WeekCalendarOwnProps;
  trigger: RefObject<HTMLButtonElement | null>;
  close: () => void;
}

const PickerContext = createContext<PickerContextValue | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} must be inside a WeekPicker.`);
  return picker;
}

export type WeekPickerOwnProps = WeekCalendarOwnProps &
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange">;

export type WeekPickerProps = WeekPickerOwnProps & Omit<DivProps, "onOpenChange">;

/**
 * Holds the week and the open state, in a box around the button. Without children it draws a
 * WeekPickerTrigger and a WeekPickerContent.
 */
export const WeekPicker = forwardRef<HTMLDivElement, WeekPickerProps>(function WeekPicker(
  { open, defaultOpen, onOpenChange, children, ...props },
  ref,
) {
  const [options, { className, ...rest }] = split(props);
  const weeks = useWeeks(options);
  const actions = useRef<PopoverRootActions | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  // The button is all there is, so what the Field says is the button's.
  const rootProps = {
    ...weeks.group.rootProps,
    role: undefined,
    "aria-labelledby": undefined,
    "aria-describedby": undefined,
  };
  return (
    <PickerContext.Provider
      value={{ weeks, options, trigger, close: () => actions.current?.close() }}
    >
      <Popover
        open={open}
        defaultOpen={defaultOpen}
        actionsRef={actions as RefObject<PopoverRootActions | null>}
        onOpenChange={(next, details) => {
          if (next && options.readOnly) details.cancel();
          else onOpenChange?.(next, details);
        }}
      >
        <div
          ref={ref}
          data-slot="week-picker"
          {...mergeProps<"div">(rootProps, rest as ComponentPropsWithoutRef<"div">)}
          className={cn("relative w-full min-w-0", className)}
        >
          {children ?? (
            <>
              <WeekPickerTrigger />
              <WeekPickerContent />
            </>
          )}
          <FieldGroupInput
            {...weeks.group.inputProps}
            focusRef={trigger as RefObject<HTMLElement | null>}
          />
        </div>
      </Popover>
    </PickerContext.Provider>
  );
});

const triggerHeights: Record<FieldSize, string> = {
  // Not a fixed height: with large text or in a narrow place a week needs two lines.
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) gap-1.5",
  md: "min-h-(--glowyx-control-md,--spacing(10)) gap-2 py-1",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) gap-2 py-1",
};

export interface WeekPickerTriggerOwnProps {
  /** What stands there while no week is chosen. Default: the label `chooseWeek`, "Choose a week". */
  placeholder?: ReactNode | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
}

export type WeekPickerTriggerProps = WeekPickerTriggerOwnProps & PopoverTriggerProps;

/**
 * The button with the chosen week. It is named by the Field around it and by the week. Outside a
 * Field, an `aria-label` says what the week is for.
 */
export const WeekPickerTrigger = forwardRef<HTMLButtonElement, WeekPickerTriggerProps>(
  function WeekPickerTrigger(
    {
      placeholder,
      variant,
      className,
      children,
      disabled,
      "aria-label": label,
      "aria-labelledby": ownLabelledBy,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) {
    const { weeks, options, trigger } = usePicker("WeekPickerTrigger");
    const { group, start, words } = weeks;
    const { size = "md", readOnly } = options;
    const inherited = useContext(FieldVariantContext);
    const id = useId();
    const labelledBy = ownLabelledBy ?? (label ? undefined : group.rootProps["aria-labelledby"]);
    const text = start && weeks.nameOf(weeks.weekFrom(start));
    return (
      <PopoverTrigger
        ref={useMergedRefs(trigger, ref)}
        data-slot="week-picker-trigger"
        data-size={size}
        data-placeholder={start ? undefined : ""}
        data-invalid={group.invalid ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        // It can be read and focused, and opens nothing.
        aria-disabled={readOnly || undefined}
        aria-label={label && `${label}, ${text ?? words.chooseWeek}`}
        aria-labelledby={labelledBy && `${labelledBy} ${id}`}
        aria-describedby={
          [group.rootProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
        }
        disabled={group.disabled || disabled}
        className={(state) =>
          cn(
            "flex cursor-default select-none items-center text-start",
            fieldClasses.box,
            fieldClasses.states,
            fieldClasses.padding[size],
            fieldClasses.text[size],
            triggerHeights[size],
            fieldVariants[variant ?? inherited],
            typeof className === "function" ? className(state) : className,
          )
        }
        {...props}
      >
        <CalendarIcon
          aria-hidden="true"
          data-slot="week-picker-icon"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <span
          id={id}
          data-slot="week-picker-value"
          className={cn("wrap-anywhere min-w-0 flex-1", !start && "text-muted-foreground")}
          suppressHydrationWarning
        >
          {children ?? text ?? placeholder ?? words.chooseWeek}
        </span>
      </PopoverTrigger>
    );
  },
);

export type WeekPickerContentProps = PopoverContentProps;

/** The popup with the calendar. What you give it stands below the month. */
export const WeekPickerContent = forwardRef<HTMLDivElement, WeekPickerContentProps>(
  function WeekPickerContent(
    { className, align = "start", children, "aria-label": label, ...props },
    ref,
  ) {
    const { weeks, options, close } = usePicker("WeekPickerContent");
    const popup = useRef<HTMLDivElement | null>(null);
    const labelledBy = label ? undefined : weeks.group.rootProps["aria-labelledby"];
    const name = labelledBy
      ? { "aria-labelledby": labelledBy }
      : { "aria-label": label ?? weeks.words.chooseWeek };
    return (
      <PopoverContent
        ref={useMergedRefs(popup, ref)}
        data-slot="week-picker-content"
        align={align}
        initialFocus={() => stopIn(popup.current)}
        className={mergeClassName("w-fit p-3", className)}
        {...name}
        {...props}
      >
        <WeekMonth
          {...name}
          weeks={weeks}
          options={options}
          onPress={(start) => {
            weeks.choose(start);
            close();
          }}
        />
        {children}
      </PopoverContent>
    );
  },
);
