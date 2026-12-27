"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  createContext,
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
  useContext,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type DateCalendarSystem,
  type DateSettings,
  type UseDateSettingsReturn,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate, weekdayNames } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  type DateMatcher,
  daysOfMonth,
  matchesDate,
  monthOf,
  type PlainDate,
  type PlainMonth,
  startOfWeek,
  type Weekday,
  weekOf,
} from "../../lib/date-utils.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

/** Months of another kind than the Gregorian ones, for the prop `system`. */
export type CalendarSystem = DateCalendarSystem;

/** What a mark is about: a meaning, or one of the chart colours for kinds of your own. */
export type CalendarTone = Tone | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

/** Something that is on a day. */
export interface CalendarMark {
  tone: CalendarTone;
  /** What it is, for screen readers: "Events". */
  label: string;
  /** How many there are. Said behind the label, as in "Events: 3", and drawn as up to three dots. Default 1. */
  count?: number | undefined;
}

/** What a calendar says about a day. This is all in which one kind of calendar differs from another. */
export interface CalendarDayChoice {
  /** Filled: the chosen day, or an end of a range. */
  selected?: boolean | undefined;
  /** The first day of a range: the band begins here. */
  rangeStart?: boolean | undefined;
  /** A day between the two ends. */
  rangeMiddle?: boolean | undefined;
  /** The last day of a range: the band ends here. */
  rangeEnd?: boolean | undefined;
  /** The band only shows what a press would choose. */
  preview?: boolean | undefined;
  /** Said behind the date in place of "selected", such as "start of range". */
  label?: string | undefined;
  /** Drawn as dots under the number, and said behind the date. */
  marks?: readonly CalendarMark[] | undefined;
}

/** All there is to know about a day that is drawn. */
export interface CalendarDayState extends CalendarDayChoice {
  /** The number of the day in its month. */
  day: number;
  today: boolean;
  /** It belongs to the month before or after. */
  outside: boolean;
  /** It can't be chosen: it is ruled out, or beyond `min` or `max`. */
  unavailable: boolean;
  /** It is before `min` or after `max`. */
  beyond: boolean;
  /** It is a day off where the locale is spoken. */
  weekend: boolean;
}

export interface CalendarMonthDetails {
  /** Who moved it: a button of the header, its menus, the keys, or a press on a day of another month. */
  reason: "previous" | "next" | "menu" | "keyboard" | "day";
}

export interface UseCalendarMonthsOptions extends DateSettings {
  /** The first month that is shown, such as "2026-12". Use with `onMonthChange`. */
  month?: PlainMonth | undefined;
  /** The month at the start. Default: that of `selected`, else today's, or the nearest that `min` and `max` allow. */
  defaultMonth?: PlainMonth | undefined;
  /** Runs when another month is to be shown. */
  onMonthChange?: ((month: PlainMonth, details: CalendarMonthDetails) => void) | undefined;
  /** How many months are shown, 1 to 12. Default `1`. */
  months?: number | undefined;
  /** How many months the buttons go. With 12 they are named by the year. Default `1`. */
  step?: number | undefined;
  /** The first day that can be chosen. */
  min?: PlainDate | null | undefined;
  /** The last day that can be chosen. */
  max?: PlainDate | null | undefined;
  /** Days that can't be chosen: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** The day the keys start from. When it changes, its month comes into view. */
  selected?: PlainDate | null | undefined;
  /** Default: the reader's own day, or that of `timeZone`. */
  today?: PlainDate | undefined;
  /** What is chosen, and what is marked. */
  dayState?: ((date: PlainDate) => CalendarDayChoice | undefined) | undefined;
  /** Runs when a day that can be chosen is pressed. */
  onDayPress?: ((date: PlainDate, event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  /** Runs with the day under the mouse or with the focus, and with `null` when there is none. Not for touch. */
  onDayHighlight?: ((date: PlainDate | null) => void) | undefined;
  /** Said behind a date: a price, or why the day can't be chosen. */
  getDayDescription?: ((date: PlainDate) => string | undefined) | undefined;
  /** How many days of the new year make a week its first. Default: 4 when weeks begin on Monday, as in ISO weeks, else 1. */
  minimalDays?: number | undefined;
  /** Nothing can be used. Default `false`. */
  disabled?: boolean | undefined;
  /** One can look through the months, and choose nothing. Default `false`. */
  readOnly?: boolean | undefined;
}

export interface CalendarDayButtonProps {
  type: "button";
  tabIndex: 0 | -1;
  disabled: boolean;
  "aria-label": string;
  "aria-current": "date" | undefined;
  "aria-disabled": true | undefined;
  "data-date": PlainDate;
  "data-outside": "" | undefined;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => void;
}

export interface CalendarGridProps {
  role: "grid";
  "aria-readonly": true | undefined;
  "aria-disabled": true | undefined;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
}

export interface UseCalendarMonthsReturn {
  /** For an element around all days: the focus is moved inside it. CalendarFrame has it already. */
  ref: RefObject<HTMLDivElement | null>;
  /** The months in view. Empty until the browser knows today, when nothing else says which. */
  months: readonly PlainMonth[];
  /** How many there are going to be. */
  count: number;
  /** `null` on a server and until the page is hydrated. */
  today: PlainDate | null;
  /** The one day that Tab reaches. */
  focusedDate: PlainDate | null;
  settings: UseDateSettingsReturn;
  disabled: boolean;
  /** "December 2026". */
  monthLabel: (month: PlainMonth) => string;
  /** The four to six weeks of a month, each of seven days, with days of the months beside it. */
  weeksOf: (month: PlainMonth) => PlainDate[][];
  /** The number of the week that begins with a day. */
  weekNumberOf: (date: PlainDate) => number;
  getDayState: (date: PlainDate, month: PlainMonth) => CalendarDayState;
  /** What a day's button needs. */
  getDayProps: (date: PlainDate, month: PlainMonth) => CalendarDayButtonProps;
  /** What the element around the days of a month needs. */
  getGridProps: () => CalendarGridProps;
  /** The button that goes back. `go` does nothing while it is `disabled`. */
  previous: { label: string; disabled: boolean; go: () => void };
  /** The button that goes on. */
  next: { label: string; disabled: boolean; go: () => void };
  /** Shows a month, as near to it as `min` and `max` allow. */
  goToMonth: (month: PlainMonth) => void;
  /** Moves the focus to a day, and shows its month. */
  focusDay: (date: PlainDate) => void;
  /** The months of the shown year, and the years, that have a day which can be chosen. */
  menus: {
    month: string;
    months: readonly { value: PlainMonth; label: string }[];
    year: string;
    years: readonly { value: string; label: string }[];
    goToYear: (year: string) => void;
  } | null;
  /** What a live region says after a button or a menu has changed the month. */
  message: string;
}

const gregorian: CalendarSystem = { id: "gregory", monthOf, daysOfMonth, addMonths, addYears };
const activeIn = (frame: HTMLElement | null) =>
  (frame?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement ?? null;
const yearOf = (month: PlainMonth) => month.slice(0, month.lastIndexOf("-"));

/**
 * The state of a calendar: which months are in view, which day the keys are on, and what each day is.
 * Give what it returns to CalendarFrame, or draw your own from it.
 */
export function useCalendarMonths(options: UseCalendarMonthsOptions = {}): UseCalendarMonthsReturn {
  const { month, defaultMonth, onMonthChange, step = 1, min, max, isDateDisabled } = options;
  const { selected, dayState, onDayPress, onDayHighlight, getDayDescription } = options;
  const { disabled = false, readOnly = false } = options;
  const count = Math.min(Math.max(Math.trunc(options.months ?? 1) || 1, 1), 12);
  const { locale, timeZone, weekStartsOn, weekend, hourCycle, now, labels } = options;
  const settings = useDateSettings({
    locale,
    timeZone,
    weekStartsOn,
    weekend,
    hourCycle,
    now,
    system: options.system,
    labels,
  });
  const words = settings.labels;
  const system = settings.system ?? gregorian;
  const calendar = settings.system?.id;
  const ownToday = useToday({ timeZone: settings.timeZone, now: settings.now });
  const today = options.today ?? ownToday;

  const ref = useRef<HTMLDivElement>(null);
  const [ownMonth, setOwnMonth] = useState<PlainMonth | null>(
    () => defaultMonth ?? (selected ? system.monthOf(selected) : null),
  );
  const [focused, setFocused] = useState<PlainDate | null>(null);
  const [announced, setAnnounced] = useState(false);
  /** The day that gets the focus as soon as it is drawn, and what had it when that was asked for. */
  const waiting = useRef<{ date: PlainDate; from: Element | null } | null>(null);
  /** Where the page keys started: two months after 31 January are 31 March, and not the 28th. */
  const pages = useRef({ from: "", months: 0, years: 0, at: "" });

  const firstDay = (month: PlainMonth) => system.daysOfMonth(month)[0] as PlainDate;
  const lastDay = (month: PlainMonth) => system.daysOfMonth(month).at(-1) as PlainDate;
  const later = (month: PlainMonth, months: number) =>
    months === 0 ? month : system.monthOf(system.addMonths(firstDay(month), months));
  const isAfter = (a: PlainMonth, b: PlainMonth) => firstDay(a) > firstDay(b);
  const clamp = (date: PlainDate) => clampDate(date, min, max);

  const first = month ?? ownMonth ?? (today ? system.monthOf(clamp(today)) : null);
  const shown = first ? Array.from({ length: count }, (_, i) => later(first, i)) : [];
  const last = shown.at(-1);
  const isInView = (date: PlainDate) => shown.includes(system.monthOf(date));

  // A value from outside, such as a field beside the calendar, brings its month along.
  const [seen, setSeen] = useState(selected);
  if (seen !== selected) {
    setSeen(selected);
    if (selected) {
      setFocused(selected);
      if (!isInView(selected)) setOwnMonth(system.monthOf(selected));
    }
  }

  const canUse = (date: PlainDate | null | undefined) =>
    Boolean(date && isInView(date) && clamp(date) === date);
  const focusedDate =
    [focused, selected, today].find(canUse) ??
    shown.flatMap((month) => system.daysOfMonth(month)).find(canUse) ??
    (first && firstDay(first));

  /** The nearest month to begin with that leaves no page without a day. */
  const within = (month: PlainMonth) => {
    const lowest = min ? system.monthOf(min) : null;
    const highest = max ? later(system.monthOf(max), 1 - count) : null;
    const low = lowest && isAfter(lowest, month) ? lowest : month;
    const high = highest && isAfter(low, highest) ? highest : low;
    return lowest && isAfter(lowest, high) ? lowest : high;
  };
  const show = (next: PlainMonth, reason: CalendarMonthDetails["reason"]) => {
    if (next === first) return;
    const isOwnMove = reason === "keyboard" || reason === "day";
    // A day that the app never showed would take the focus from the button much later.
    if (!isOwnMove) waiting.current = null;
    setOwnMonth(next);
    setAnnounced(!isOwnMove);
    onMonthChange?.(next, { reason });
  };

  const focusWaiting = () => {
    const frame = ref.current;
    const { date, from } = waiting.current ?? {};
    const day = date
      ? frame?.querySelector<HTMLElement>(`[data-date="${date}"]:not([data-outside])`)
      : null;
    // A calendar whose month is set from outside may draw the day later.
    if (!frame || !day) return;
    waiting.current = null;
    const active = activeIn(frame);
    // Somebody may have gone on to another field in the meantime.
    const isElsewhere =
      active && active !== from && active !== day.ownerDocument.body && !frame.contains(active);
    if (!isElsewhere) day.focus();
  };

  const moveTo = (target: PlainDate, reason: "keyboard" | "day") => {
    const date = clamp(target);
    setFocused(date);
    waiting.current = { date, from: activeIn(ref.current) };
    // At once when it is there: a press that changes nothing isn't followed by a render.
    focusWaiting();
    if (!first || !last || isInView(date)) return;
    const month = system.monthOf(date);
    show(isAfter(month, last) ? later(month, 1 - count) : month, reason);
  };

  useIsomorphicLayoutEffect(focusWaiting);

  const turnPage = (date: PlainDate, months: number, years: number) => {
    const page = pages.current;
    const start = page.at === date ? page : { from: date, months: 0, years: 0 };
    const next = { from: start.from, months: start.months + months, years: start.years + years };
    const at = clamp(system.addMonths(system.addYears(next.from, next.years), next.months));
    // At a limit it doesn't count on, or the way back would need as many presses.
    if (at !== date) pages.current = { ...next, at };
    return at;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: PlainDate) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const week = startOfWeek(date, settings.weekStartsOn);
    const page = event.shiftKey ? ([0, 1] as const) : ([1, 0] as const);
    const targets: Record<string, () => PlainDate> = {
      ArrowLeft: () => addDays(date, isRtl ? 1 : -1),
      ArrowRight: () => addDays(date, isRtl ? -1 : 1),
      ArrowUp: () => addDays(date, -7),
      ArrowDown: () => addDays(date, 7),
      Home: () => week,
      End: () => addDays(week, 6),
      PageUp: () => turnPage(date, -page[0], -page[1]),
      PageDown: () => turnPage(date, page[0], page[1]),
    };
    const target = targets[event.key];
    if (!target) return;
    event.preventDefault();
    moveTo(target(), "keyboard");
  };

  const numbers = useMemo(
    () => new Intl.NumberFormat(settings.locale, { useGrouping: false }),
    [settings.locale],
  );
  const monthLabel = (month: PlainMonth) =>
    formatDate(firstDay(month), {
      locale: settings.locale,
      calendar,
      parts: { month: "long", year: "numeric" },
    });

  const getDayState = (date: PlainDate, month: PlainMonth): CalendarDayState => ({
    ...dayState?.(date),
    day: settings.system
      ? system.daysOfMonth(system.monthOf(date)).indexOf(date) + 1
      : Number(date.slice(8)),
    today: date === today,
    outside: system.monthOf(date) !== month,
    unavailable: clamp(date) !== date || matchesDate(date, isDateDisabled),
    beyond: clamp(date) !== date,
    weekend: settings.weekend.includes(new Date(`${date}T00:00Z`).getUTCDay() as Weekday),
  });

  const nameOf = (date: PlainDate, state: CalendarDayState) => {
    const chosen = state.selected || state.rangeStart || state.rangeMiddle || state.rangeEnd;
    const description = getDayDescription?.(date);
    return [
      formatDate(date, { locale: settings.locale, calendar, dateStyle: "full" }),
      state.today && words.today,
      state.label ?? (chosen && !state.preview && words.selected),
      ...(state.marks ?? []).map(({ label, count }) =>
        // In this order no language needs another form of the word for another number.
        count === undefined ? label : `${label}: ${numbers.format(count)}`,
      ),
      state.unavailable && !description && words.unavailable,
      description,
    ]
      .filter(Boolean)
      .join(", ");
  };

  const getDayProps = (date: PlainDate, month: PlainMonth): CalendarDayButtonProps => {
    const state = getDayState(date, month);
    return {
      type: "button",
      disabled,
      tabIndex: date === focusedDate && !state.outside ? 0 : -1,
      "aria-label": nameOf(date, state),
      "aria-current": state.today ? "date" : undefined,
      // Not the attribute `disabled`: the keys walk over the day, so that one learns why it is off.
      "aria-disabled": state.unavailable || undefined,
      "data-date": date,
      "data-outside": state.outside ? "" : undefined,
      onClick: (event) => {
        // Safari gives a pressed button no focus. A day of another month takes it to its own place.
        if (clamp(date) === date) moveTo(date, "day");
        if (!state.unavailable && !readOnly) onDayPress?.(date, event);
      },
      onFocus: () => {
        if (state.outside) return;
        setFocused(date);
        // Or a calendar that nobody has moved would follow midnight into another month.
        if (first) setOwnMonth(first);
        onDayHighlight?.(date);
      },
      onKeyDown: (event) => onKeyDown(event, date),
      onPointerEnter: ({ pointerType }) => {
        if (pointerType !== "touch") onDayHighlight?.(date);
      },
    };
  };

  const stepTo = (reason: "previous" | "next"): UseCalendarMonthsReturn["next"] => {
    const isNext = reason === "next";
    const to = first && within(later(first, isNext ? step : -step));
    const isLast =
      !first ||
      !last ||
      (isNext ? Boolean(max && lastDay(last) >= max) : Boolean(min && firstDay(first) <= min));
    const isYear = step === 12;
    return {
      label: isNext
        ? isYear
          ? words.nextYear
          : words.nextMonth
        : isYear
          ? words.previousYear
          : words.previousMonth,
      disabled: disabled || isLast || to === first,
      go: () => {
        if (to && !disabled && !isLast) show(to, reason);
      },
    };
  };

  const menusOf = (month: PlainMonth): NonNullable<UseCalendarMonthsReturn["menus"]> => {
    const year = yearOf(month);
    const isOpen = (month: PlainMonth) =>
      !(min && lastDay(month) < min) && !(max && firstDay(month) > max);
    const inYear: PlainMonth[] = [month];
    for (const by of [-1, 1]) {
      let next = later(month, by);
      while (yearOf(next) === year && !inYear.includes(next)) {
        inYear.push(next);
        next = later(next, by);
      }
    }
    const around = Number(yearOf(today ? system.monthOf(today) : month));
    const from = min ? Number(yearOf(system.monthOf(min))) : around - 100;
    const to = max ? Number(yearOf(system.monthOf(max))) : around + 10;
    const low = Math.min(from, Number(year));
    const years = Array.from({ length: Math.max(to, Number(year)) - low + 1 }, (_, i) => low + i);
    return {
      month,
      months: inYear
        .filter((one) => one === month || isOpen(one))
        .sort((a, b) => (isAfter(a, b) ? 1 : -1))
        .map((value) => ({
          value,
          label: formatDate(firstDay(value), {
            locale: settings.locale,
            calendar,
            parts: { month: "long" },
          }),
        })),
      year,
      years: years.map((year) => ({
        value: String(year).padStart(4, "0"),
        label: numbers.format(year),
      })),
      goToYear: (to) =>
        show(
          within(system.monthOf(system.addYears(firstDay(month), Number(to) - Number(year)))),
          "menu",
        ),
    };
  };

  return {
    ref,
    months: shown,
    count,
    today,
    focusedDate,
    settings,
    disabled,
    monthLabel,
    weeksOf: (month) => {
      const days = system.daysOfMonth(month);
      const start = startOfWeek(days[0] as PlainDate, settings.weekStartsOn);
      const weeks: PlainDate[][] = [];
      for (let day = start; day <= (days.at(-1) as PlainDate); day = addDays(day, 7)) {
        weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
        if (addDays(day, 7) === day) break;
      }
      return weeks;
    },
    weekNumberOf: (date) => {
      const { weekStartsOn } = settings;
      const { minimalDays = weekStartsOn === 1 ? 4 : 1 } = options;
      return weekOf(date, { weekStartsOn, minimalDays }).week;
    },
    getDayState,
    getDayProps,
    getGridProps: () => ({
      role: "grid",
      "aria-readonly": readOnly || undefined,
      "aria-disabled": disabled || undefined,
      onBlur: ({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) onDayHighlight?.(null);
      },
      onPointerLeave: () => onDayHighlight?.(null),
    }),
    previous: stepTo("previous"),
    next: stepTo("next"),
    goToMonth: (month) => show(within(month), "menu"),
    focusDay: (date) => moveTo(date, "day"),
    get menus() {
      return first ? menusOf(first) : null;
    },
    message:
      announced && first && last
        ? first === last
          ? monthLabel(first)
          : words.range(monthLabel(first), monthLabel(last))
        : "",
  };
}

/** The size of a day: a square of 32, 36 or 44px. */
export type CalendarSize = "sm" | "md" | "lg";

interface FrameContextValue {
  calendar: UseCalendarMonthsReturn;
  size: CalendarSize;
  caption: "label" | "menus";
  showWeekNumbers: boolean;
  showOutsideDays: boolean;
  renderDay: ((date: PlainDate, state: CalendarDayState) => ReactNode) | undefined;
}

const FrameContext = createContext<FrameContextValue | null>(null);

function useFrame(part: string): FrameContextValue {
  const frame = useContext(FrameContext);
  if (!frame) throw new Error(`Glowyx UI: ${part} must be inside a CalendarFrame.`);
  return frame;
}

const sizeClasses = {
  sm: "text-[0.8125rem] [--glowyx-calendar-day:var(--glowyx-calendar-day-size,2rem)]",
  md: "text-sm [--glowyx-calendar-day:var(--glowyx-calendar-day-size,2.25rem)]",
  lg: "text-base [--glowyx-calendar-day:var(--glowyx-calendar-day-size,2.75rem)]",
};

export interface CalendarFrameOwnProps {
  /** What useCalendarMonths returned. */
  calendar: UseCalendarMonthsReturn;
  /** Days of 32, 36 or 44px. They get narrower where there is no room. Default `"md"`. */
  size?: CalendarSize | undefined;
  /** Writes the month, or lets people choose it and the year from menus. Default `"label"`. */
  caption?: "label" | "menus" | undefined;
  /** Puts the number of each week before it. Default `false`. */
  showWeekNumbers?: boolean | undefined;
  /** Shows the days of the months beside it, quietly. Default: with one month, and not with several. */
  showOutsideDays?: boolean | undefined;
  /** What stands under the number of a day, such as a price. It has one short line. */
  renderDay?: ((date: PlainDate, state: CalendarDayState) => ReactNode) | undefined;
  /** What stands below the months, such as a CalendarLegend. */
  footer?: ReactNode | undefined;
  /** Your own arrangement of the parts, in place of the header and the months. */
  children?: ReactNode | undefined;
}

export type CalendarFrameProps = CalendarFrameOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof CalendarFrameOwnProps>;

/** The box of a calendar: one header, one to twelve months and a footer. Name it with an `aria-label`. */
export const CalendarFrame = forwardRef<HTMLDivElement, CalendarFrameProps>(function CalendarFrame(
  {
    calendar,
    size = "md",
    caption = "label",
    showWeekNumbers = false,
    showOutsideDays = calendar.count === 1,
    renderDay,
    footer,
    children,
    className,
    ...props
  },
  ref,
) {
  useImperativeHandle(ref, () => calendar.ref.current as HTMLDivElement, [calendar.ref]);
  const months = Array.from({ length: calendar.count }, (_, index) => index);
  return (
    <FrameContext.Provider
      value={{ calendar, size, caption, showWeekNumbers, showOutsideDays, renderDay }}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this, and Calendar may stand in one */}
      <div
        ref={calendar.ref as RefObject<HTMLDivElement>}
        role="group"
        data-slot="calendar-frame"
        data-size={size}
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        data-disabled={calendar.disabled ? "" : undefined}
        className={cn(
          "relative flex w-fit max-w-full flex-col gap-2 text-foreground",
          sizeClasses[size],
          renderDay
            ? "[--glowyx-calendar-height:calc(var(--glowyx-calendar-day)+0.875rem)]"
            : "[--glowyx-calendar-height:var(--glowyx-calendar-day)]",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <CalendarHeader />
            <div
              data-slot="calendar-months"
              className="flex max-w-full flex-wrap justify-center gap-x-6 gap-y-4"
            >
              {months.map((index) => (
                <CalendarMonthGrid key={index} index={index} />
              ))}
            </div>
          </>
        )}
        {footer}
        {/* The arrow keys move the focus, which is said by itself. A button leaves it where it is. */}
        <span aria-live="polite" data-slot="calendar-status" className="sr-only">
          {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
          {calendar.message}
        </span>
      </div>
    </FrameContext.Provider>
  );
});

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

function CalendarMenus({ calendar }: { calendar: UseCalendarMonthsReturn }) {
  const { menus, settings, disabled } = calendar;
  if (!menus) return null;
  const choices = [
    {
      label: settings.labels.chooseMonth,
      value: menus.month,
      items: menus.months,
      go: calendar.goToMonth,
    },
    {
      label: settings.labels.chooseYear,
      value: menus.year,
      items: menus.years,
      go: menus.goToYear,
    },
  ];
  return (
    <div data-slot="calendar-menus" className="-ms-2 flex min-w-0 flex-wrap">
      {choices.map(({ label, value, items, go }) => (
        // In a Field of its own: the control of the one around the calendar is the day.
        <BaseField.Root key={label} render={contentsOnly}>
          <Select
            items={items}
            value={value}
            disabled={disabled}
            onValueChange={(next) => next && go(next)}
          >
            <SelectTrigger
              size="sm"
              variant="plain"
              aria-label={label}
              className="w-auto gap-1 px-2 font-medium data-disabled:opacity-100"
            >
              <SelectValue suppressHydrationWarning />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </BaseField.Root>
      ))}
    </div>
  );
}

export type CalendarHeaderProps = HTMLAttributes<HTMLDivElement>;

/** The month, or its menus, and the buttons that go to the one before and the one after. */
export const CalendarHeader = forwardRef<HTMLDivElement, CalendarHeaderProps>(
  function CalendarHeader({ className, ...props }, ref) {
    const { calendar, caption } = useFrame("CalendarHeader");
    const { count, months, previous, next } = calendar;
    // Several months have a heading each, and the buttons stand in the row of the first one's.
    const isOver = count > 1 && caption === "label";
    return (
      <div
        ref={ref}
        data-slot="calendar-header"
        className={cn(
          // With huge text in a narrow place the buttons go below the month.
          "flex flex-wrap items-center justify-end gap-x-2",
          isOver ? "absolute end-0 top-0 z-10" : "min-h-8 w-full",
          className,
        )}
        {...props}
      >
        {isOver ? null : (
          <div
            data-slot="calendar-caption"
            className="me-auto min-w-0 flex-1 basis-24 ps-2 font-medium"
            suppressHydrationWarning
          >
            {caption === "menus" ? (
              <CalendarMenus calendar={calendar} />
            ) : (
              months[0] && calendar.monthLabel(months[0])
            )}
          </div>
        )}
        <div data-slot="calendar-steps" className="flex shrink-0">
          {[previous, next].map(({ label, disabled, go }, index) => (
            <Button
              key={index === 0 ? "previous" : "next"}
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              // The last press switches the button off, and it keeps the focus.
              disabled={disabled}
              focusableWhenDisabled={!calendar.disabled}
              onClick={go}
            >
              {index === 0 ? (
                <ChevronLeftIcon
                  data-slot="calendar-step-icon"
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              ) : (
                <ChevronRightIcon
                  data-slot="calendar-step-icon"
                  aria-hidden="true"
                  className="rtl:rotate-180"
                />
              )}
            </Button>
          ))}
        </div>
      </div>
    );
  },
);

export interface CalendarMonthGridOwnProps {
  /** Which of the months in view it draws, from 0. Default `0`. */
  index?: number | undefined;
}

export type CalendarMonthGridProps = CalendarMonthGridOwnProps & HTMLAttributes<HTMLDivElement>;

/** Short names of the days, or single letters where the short ones are long, as in Arabic. */
function weekdayHeads(locale: Intl.LocalesArgument, weekStartsOn: number): string[] {
  const short = weekdayNames(locale, "short", weekStartsOn);
  return short.some((name) => name.length > 4)
    ? weekdayNames(locale, "narrow", weekStartsOn)
    : short;
}

/** The table of one month. It is as high as one of six weeks, so that nothing below it moves. */
export const CalendarMonthGrid = forwardRef<HTMLDivElement, CalendarMonthGridProps>(
  function CalendarMonthGrid({ index = 0, className, ...props }, ref) {
    const { calendar, caption, showWeekNumbers } = useFrame("CalendarMonthGrid");
    const { count, months, settings } = calendar;
    const { locale, weekStartsOn } = settings;
    const month = months[index];
    const heads = useMemo(() => weekdayHeads(locale, weekStartsOn), [locale, weekStartsOn]);
    const names = useMemo(() => weekdayNames(locale, "long", weekStartsOn), [locale, weekStartsOn]);
    return (
      <div
        ref={ref}
        data-slot="calendar-month"
        className={cn(
          "max-w-full",
          showWeekNumbers
            ? "w-[calc(var(--glowyx-calendar-day)*8)]"
            : "w-[calc(var(--glowyx-calendar-day)*7)]",
          className,
        )}
        {...props}
      >
        {count > 1 ? (
          <div
            data-slot="calendar-month-title"
            aria-hidden="true"
            className={cn(
              "mb-2 flex min-h-8 items-center px-2 font-medium",
              // Room for the buttons, also beside the last month when they stand in one row.
              caption === "label" && "pe-18",
            )}
            suppressHydrationWarning
          >
            {month && calendar.monthLabel(month)}
          </div>
        ) : null}
        <div
          data-slot="calendar-month-body"
          className="@container min-h-[calc((var(--glowyx-calendar-height)+0.25rem)*6+1.75rem)]"
        >
          <table
            {...calendar.getGridProps()}
            data-slot="calendar-grid"
            aria-label={month && calendar.monthLabel(month)}
            aria-busy={month ? undefined : true}
            className="w-full table-fixed border-collapse"
            suppressHydrationWarning
          >
            <thead data-slot="calendar-weekdays">
              <tr data-slot="calendar-weekdays-row">
                {showWeekNumbers ? <td data-slot="calendar-corner" className="p-0" /> : null}
                {heads.map((head, day) => (
                  <th
                    key={names[day]}
                    scope="col"
                    abbr={names[day]}
                    aria-label={names[day]}
                    data-slot="calendar-weekday"
                    className="h-7 p-0 text-center font-normal text-[length:min(0.75rem,6cqi)] text-muted-foreground"
                    suppressHydrationWarning
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody data-slot="calendar-weeks">
              {month &&
                calendar.weeksOf(month).map((week) => (
                  <tr key={week[0]} data-slot="calendar-week">
                    {showWeekNumbers ? <CalendarWeekNumber date={week[0] as PlainDate} /> : null}
                    {week.map((date) => (
                      <CalendarDay key={date} date={date} month={month} />
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  },
);

export interface CalendarWeekNumberOwnProps {
  /** The first day of the week. */
  date: PlainDate;
}

export type CalendarWeekNumberProps = CalendarWeekNumberOwnProps &
  ThHTMLAttributes<HTMLTableCellElement>;

/** The number of a week, at the head of its row. */
export const CalendarWeekNumber = forwardRef<HTMLTableCellElement, CalendarWeekNumberProps>(
  function CalendarWeekNumber({ date, className, ...props }, ref) {
    const { calendar } = useFrame("CalendarWeekNumber");
    const week = calendar.weekNumberOf(date);
    return (
      <th
        ref={ref}
        scope="row"
        data-slot="calendar-week-number"
        aria-label={calendar.settings.labels.week(week)}
        className={cn(
          "p-0 text-center font-normal text-[length:min(0.75rem,6cqi)] text-muted-foreground tabular-nums",
          className,
        )}
        {...props}
      >
        {week}
      </th>
    );
  },
);

/** The band of a range, behind the numbers. It ends in the middle of the first and the last day, or around them when they aren't filled. */
const bandClasses = [
  "before:absolute before:inset-y-0.5 before:bg-(--glowyx-calendar-fill,--theme(--color-primary))/12 before:content-['']",
  "first-of-type:before:rounded-s-(--glowyx-calendar-day-radius,--theme(--radius-md)) last-of-type:before:rounded-e-(--glowyx-calendar-day-radius,--theme(--radius-md))",
  "data-preview:before:border-(color:--glowyx-calendar-fill,--theme(--color-primary))/60 data-preview:before:border-y data-preview:before:border-dashed",
  "forced-colors:before:border-[Highlight] forced-colors:before:border-y",
].join(" ");

const dayClasses = [
  "relative mx-auto flex h-(--glowyx-calendar-height) w-full max-w-(--glowyx-calendar-day) flex-col items-center justify-center rounded-(--glowyx-calendar-day-radius,--theme(--radius-md))",
  "cursor-(--glowyx-cursor-action,pointer) select-none border-0 bg-transparent p-0 text-inherit tabular-nums leading-none [font:inherit]",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
  // The keys and the focus still reach it.
  "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:opacity-50 forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
].join(" ");

const chosenDay = [
  "bg-(--glowyx-calendar-fill,--theme(--color-primary)) text-primary-foreground [print-color-adjust:exact]",
  "shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--glowyx-calendar-fill,--theme(--color-primary))_calc(var(--glow-dark,0)*75%),transparent)]",
  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
].join(" ");

const quietDay =
  "[:where(&:not(:disabled,[aria-disabled]))]:hover:bg-muted [:where(&:not(:disabled,[aria-disabled]))]:hover:forced-colors:outline";

export interface CalendarDayOwnProps {
  date: PlainDate;
  /** The month whose table it stands in. A day of another one is an outside day. */
  month: PlainMonth;
}

export type CalendarDayProps = CalendarDayOwnProps & TdHTMLAttributes<HTMLTableCellElement>;

/** A cell with the button of a day in it. `children` stand under the number, in place of `renderDay`'s. */
export const CalendarDay = forwardRef<HTMLTableCellElement, CalendarDayProps>(function CalendarDay(
  { date, month, className, children, ...props },
  ref,
) {
  const { calendar, showOutsideDays, renderDay } = useFrame("CalendarDay");
  const state = calendar.getDayState(date, month);
  const { selected, rangeStart, rangeMiddle, rangeEnd, preview, marks = [], outside } = state;
  // The place stays, or the days of the first week would move to its start.
  if (outside && !showOutsideDays) {
    return <td ref={ref} data-slot="calendar-day-cell" className="p-0" {...props} />;
  }
  const isBand = rangeMiddle || Boolean(rangeStart) !== Boolean(rangeEnd);
  const flag = (value: boolean | undefined) => (value ? "" : undefined);
  const below = children ?? renderDay?.(date, state);
  // Three dots at most, and one of each kind before a second of any.
  const dots = [0, 1, 2]
    .flatMap((nth) => marks.filter(({ count = 1 }) => count > nth))
    .slice(0, 3)
    .sort((a, b) => marks.indexOf(a) - marks.indexOf(b));
  const number = new Intl.NumberFormat(calendar.settings.locale).format(state.day);
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: the button in it has the focus
    <td
      ref={ref}
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: what a td in a grid is, written out for tests
      role="gridcell"
      data-slot="calendar-day-cell"
      data-selected={flag(selected)}
      data-range-start={flag(rangeStart)}
      data-range-middle={flag(rangeMiddle)}
      data-range-end={flag(rangeEnd)}
      data-preview={flag(preview)}
      data-today={flag(state.today)}
      data-weekend={flag(state.weekend)}
      data-unavailable={flag(state.unavailable)}
      aria-selected={(!preview && (selected || rangeStart || rangeMiddle || rangeEnd)) || undefined}
      className={cn(
        "relative px-0 py-0.5 text-center",
        isBand && bandClasses,
        isBand &&
          (rangeMiddle
            ? "before:inset-x-0"
            : rangeStart
              ? cn(
                  "before:end-0",
                  selected
                    ? "before:start-1/2"
                    : "before:start-0 before:rounded-s-(--glowyx-calendar-day-radius,--theme(--radius-md))",
                )
              : cn(
                  "before:start-0",
                  selected
                    ? "before:end-1/2"
                    : "before:end-0 before:rounded-e-(--glowyx-calendar-day-radius,--theme(--radius-md))",
                )),
        className,
      )}
      {...props}
    >
      <button
        {...calendar.getDayProps(date, month)}
        data-slot="calendar-day"
        className={cn(
          dayClasses,
          selected ? chosenDay : quietDay,
          isBand &&
            !selected &&
            "hover:not-disabled:not-aria-disabled:bg-(--glowyx-calendar-fill,--theme(--color-primary))/12",
          outside && !selected && "text-muted-foreground",
          state.today && "font-semibold",
          state.today && !selected && "text-primary",
        )}
        suppressHydrationWarning
      >
        <span
          data-slot="calendar-day-number"
          className={cn(
            // Days get narrower than their numbers where text is huge.
            "text-[length:min(1em,8cqi)]",
            // Ruled out by the app, unlike a day beyond the limits.
            state.unavailable && !state.beyond && "line-through",
            Boolean(below) && "mb-0.5",
          )}
          suppressHydrationWarning
        >
          {number}
        </span>
        {renderDay || children ? (
          <span
            data-slot="calendar-day-content"
            className={cn(
              "flex h-3.5 max-w-full items-center justify-center overflow-hidden whitespace-nowrap font-normal text-[length:min(0.6875rem,6cqi)]",
              !selected && "text-muted-foreground",
            )}
          >
            {below}
          </span>
        ) : null}
        {dots.length > 0 || state.today ? (
          <span
            aria-hidden="true"
            data-slot="calendar-day-marks"
            className="absolute inset-x-0 bottom-1 flex justify-center gap-0.5"
          >
            {dots.length > 0 ? (
              dots.map(({ tone }, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: dots of one tone are alike, and their places are all they have
                <Mark key={index} tone={tone} on={selected ? "primary" : "page"} />
              ))
            ) : (
              <Mark tone="brand" on={selected ? "primary" : "page"} />
            )}
          </span>
        ) : null}
      </button>
    </td>
  );
});

const markTones: Record<CalendarTone, string> = {
  ...toneRing,
  "chart-1": "[--glowyx-tone:--theme(--color-chart-1)]",
  "chart-2": "[--glowyx-tone:--theme(--color-chart-2)]",
  "chart-3": "[--glowyx-tone:--theme(--color-chart-3)]",
  "chart-4": "[--glowyx-tone:--theme(--color-chart-4)]",
  "chart-5": "[--glowyx-tone:--theme(--color-chart-5)]",
};

const disc = "size-1 rounded-full bg-(--glowyx-tone)";
const square = "size-1 bg-(--glowyx-tone)";
const diamond = "size-1 rotate-45 bg-(--glowyx-tone)";
const ring = "size-1.25 rounded-full border border-(--glowyx-tone)";
const bar = "h-1 w-2 rounded-full bg-(--glowyx-tone)";
/** Each tone has a shape as well, for eyes that don't tell its colour from the next one's. */
const markShapes: Record<CalendarTone, string> = {
  ...{ default: ring, brand: disc, info: disc, success: bar, warning: diamond, error: square },
  ...{ "chart-1": disc, "chart-2": square, "chart-3": diamond, "chart-4": ring, "chart-5": bar },
};

function Mark({ tone, on = "page" }: { tone: CalendarTone; on?: "page" | "primary" }) {
  return (
    <span
      data-slot="calendar-mark"
      className={cn(
        "shrink-0 self-center [print-color-adjust:exact]",
        // On the chosen day's fill a colour of its own could vanish.
        on === "primary" ? "[--glowyx-tone:currentColor]" : markTones[tone],
        "forced-colors:forced-color-adjust-none forced-colors:[--glowyx-tone:currentColor]",
        markShapes[tone],
      )}
    />
  );
}

export interface CalendarLegendOwnProps {
  /** What the marks mean, each with its tone, and with how many there are if you like. */
  items: readonly CalendarMark[];
  /** The language of the numbers. Default: the reader's own, or what a DateSettingsProvider says. */
  locale?: Intl.LocalesArgument | undefined;
}

export type CalendarLegendProps = CalendarLegendOwnProps &
  Omit<HTMLAttributes<HTMLUListElement>, "children">;

/** What the marks of a calendar mean. For the `footer` of its frame, or anywhere near it. */
export const CalendarLegend = forwardRef<HTMLUListElement, CalendarLegendProps>(
  function CalendarLegend({ items, locale: ownLocale, className, ...props }, ref) {
    const { locale } = useDateSettings({ locale: ownLocale });
    return (
      <ul
        ref={ref}
        data-slot="calendar-legend"
        className={cn(
          "m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 px-2 text-muted-foreground text-xs",
          className,
        )}
        {...props}
      >
        {items.map(({ tone, label, count }) => (
          <li
            key={`${tone} ${label}`}
            data-slot="calendar-legend-item"
            className="flex min-w-0 items-center gap-1.5"
          >
            <span
              aria-hidden="true"
              data-slot="calendar-legend-mark"
              className="flex scale-150 px-0.5"
            >
              <Mark tone={tone} />
            </span>
            <span data-slot="calendar-legend-label" className="wrap-anywhere">
              {label}
            </span>
            {count === undefined ? null : (
              <span
                data-slot="calendar-legend-count"
                className="font-medium text-foreground tabular-nums"
                suppressHydrationWarning
              >
                {new Intl.NumberFormat(locale).format(count)}
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  },
);
