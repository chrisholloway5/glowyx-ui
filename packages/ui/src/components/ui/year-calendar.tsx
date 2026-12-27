"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type DateLabels,
  type DateSettings,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate, weekdayNames } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  type DateMatcher,
  type DateRange,
  daysOfMonth,
  matchesDate,
  monthOf,
  orderDateRange,
  type PlainDate,
  type PlainMonth,
  type Weekday,
} from "../../lib/date-utils.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import {
  CalendarLegend,
  type CalendarMark,
  type CalendarTone,
  useCalendarMonths,
} from "./calendar-parts.js";

/** What is on a day. */
export interface YearCalendarMark {
  tone: CalendarTone;
  /** What kind of day it is: "Public holiday". All of one kind are counted together in the legend. */
  label: string;
  /** Which one it is, such as "New Year's Day". Said behind its kind, and shown under the mouse. */
  name?: string | undefined;
}

/** Days in a row that belong together. Both ends belong to it. */
export interface YearCalendarSpan extends YearCalendarMark {
  start: PlainDate;
  end: PlainDate;
}

export interface YearCalendarLabels extends DateLabels {
  /** Said behind the first day of a range. Default "start of range". */
  rangeStart: string;
  /** Said behind the last day of a range. Default "end of range". */
  rangeEnd: string;
  /** Said after the first press of a range. Default "Start 24 December 2026. Choose the last day." */
  chooseEnd: (start: string) => string;
}

const english = {
  rangeStart: "start of range",
  rangeEnd: "end of range",
  chooseEnd: (start) => `Start ${start}. Choose the last day.`,
} satisfies Partial<YearCalendarLabels>;

interface YearCalendarBaseProps
  extends Omit<DateSettings, "hourCycle" | "system" | "labels" | "now"> {
  /** The year that is shown, when you keep it yourself. With `startMonth`, the year it starts in. */
  year?: number | undefined;
  /** The year at the start. Default the one of the chosen day, else this year. */
  defaultYear?: number | undefined;
  /** Called when another year is to be shown. */
  onYearChange?: ((year: number) => void) | undefined;
  /** The first month, 1 to 12: 9 for a school year, 4 for a fiscal year that starts in April. Default `1`. */
  startMonth?: number | undefined;
  /** What is on a day, or `null`. It is asked for each day of the year. */
  marks?:
    | ((date: PlainDate) => YearCalendarMark | readonly YearCalendarMark[] | null | undefined)
    | undefined;
  /** Days in a row, each drawn as one band. */
  spans?: readonly YearCalendarSpan[] | undefined;
  /** Says below the months what the marks mean, and how many days each kind has. Default `false`. */
  legend?: boolean | undefined;
  /** Days of 24 or 28px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /**
   * With one month below the other, as on a phone, brings the present one to the top when the
   * calendar appears. For a page that is about the calendar: it scrolls. Default `false`.
   */
  scrollToToday?: boolean | undefined;
  /** The marks are still on their way. Default `false`. */
  loading?: boolean | undefined;
  /** Runs when a day that can be chosen is pressed. */
  onDayPress?: ((date: PlainDate) => void) | undefined;
  /** Makes the name of each month a button. */
  onMonthPress?: ((month: PlainMonth) => void) | undefined;
  /** The first day that can be chosen. No year before its own can be shown. */
  min?: PlainDate | null | undefined;
  /** The last day that can be chosen. No year after its own can be shown. */
  max?: PlainDate | null | undefined;
  /** Days that can't be chosen: a function, or a list of days and ranges. */
  isDateDisabled?: DateMatcher | undefined;
  /** Nothing can be used. Default `false`. */
  disabled?: boolean | undefined;
  /** The moment on the server, so that its HTML can show this year and today. */
  now?: DateSettings["now"] | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof YearCalendarLabels]?: YearCalendarLabels[Name] | undefined }
    | undefined;
}

export interface YearCalendarNoneProps extends YearCalendarBaseProps {
  /** What a press chooses: nothing, a day, or a first and a last day. Default `"none"`. */
  selection?: "none" | undefined;
  value?: never | undefined;
  defaultValue?: never | undefined;
  onValueChange?: never | undefined;
  acrossDisabled?: never | undefined;
}

export interface YearCalendarSingleProps extends YearCalendarBaseProps {
  /** What a press chooses: nothing, a day, or a first and a last day. Default `"none"`. */
  selection: "single";
  /** The chosen day, when you keep it yourself. `null` is none. */
  value?: PlainDate | null | undefined;
  /** The day chosen at the start. Default none. */
  defaultValue?: PlainDate | null | undefined;
  /** Runs with the day that was pressed. */
  onValueChange?: ((value: PlainDate) => void) | undefined;
  acrossDisabled?: never | undefined;
}

export interface YearCalendarRangeProps extends YearCalendarBaseProps {
  /** What a press chooses: nothing, a day, or a first and a last day. Default `"none"`. */
  selection: "range";
  /** The chosen range, when you keep it yourself. `null` is none. */
  value?: DateRange | null | undefined;
  /** The range chosen at the start. Default none. */
  defaultValue?: DateRange | null | undefined;
  /** Runs when both ends are chosen, with the earlier day as `start`. */
  onValueChange?: ((value: { start: PlainDate; end: PlainDate }) => void) | undefined;
  /** A range may run over days that can't be chosen. Default `false`. */
  acrossDisabled?: boolean | undefined;
}

export type YearCalendarOwnProps =
  YearCalendarNoneProps | YearCalendarSingleProps | YearCalendarRangeProps;

export type YearCalendarProps = YearCalendarOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof YearCalendarRangeProps | "children" | "onChange">;

/** A kind on one day, and whether its band goes on to the days beside it. */
interface Kind {
  tone: CalendarTone;
  /** A mark is a tile. A band has an end here or none. */
  first: boolean;
  last: boolean;
  /** It has its sign here: on each marked day, and on the first one of a band. */
  signed: boolean;
}

/** All that is drawn of a day. Only plain values: two days that say the same are the same. */
interface Day {
  date: PlainDate;
  text: string;
  name: string | undefined;
  hint: string | undefined;
  kinds: Kind[];
  today: boolean;
  weekend: boolean;
  unavailable: boolean;
  /** It is before `min` or after `max`: faint, and not struck through. */
  beyond: boolean;
  /** The one that Tab reaches. */
  tab: boolean;
  chosen: "selected" | "start" | "middle" | "end" | undefined;
  preview: boolean;
}

const tones: Record<CalendarTone, string> = {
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
/** The same as in CalendarLegend, for eyes that don't tell one soft fill from the next. */
const signs: Record<CalendarTone, string> = {
  ...{ default: ring, brand: disc, info: disc, success: bar, warning: diamond, error: square },
  ...{ "chart-1": disc, "chart-2": square, "chart-3": diamond, "chart-4": ring, "chart-5": bar },
};

/** One column has the higher days of a phone. In all others they are at least as wide as they are high. */
const sizes = {
  sm: {
    root: "max-w-[60rem] text-[0.6875rem]",
    months: [
      "gap-x-5 gap-y-4 [--glowyx-year-calendar-day:var(--glowyx-year-calendar-day-height,2rem)]",
      "@min-[23rem]:grid-cols-2 @min-[23rem]:[--glowyx-year-calendar-day:var(--glowyx-year-calendar-day-height,1.5rem)]",
      "@min-[35rem]:grid-cols-3 @min-[47rem]:grid-cols-4",
    ],
  },
  md: {
    root: "max-w-[72rem] text-xs print:text-[0.6875rem]",
    months: [
      "gap-x-6 gap-y-5 [--glowyx-year-calendar-day:var(--glowyx-year-calendar-day-height,2.25rem)]",
      "@min-[27rem]:grid-cols-2 @min-[27rem]:[--glowyx-year-calendar-day:var(--glowyx-year-calendar-day-height,1.75rem)]",
      "@min-[41rem]:grid-cols-3 @min-[54rem]:grid-cols-4",
    ],
  },
};

/** Behind the number, and above the band of a chosen range. */
function Fills({ kinds }: { kinds: readonly Kind[] }) {
  // More than two halves would be stripes, and nobody could name them.
  const drawn = kinds.length > 2 ? kinds.slice(0, 1) : kinds;
  const isHalf = drawn.length > 1;
  // Where one half goes on into the next day, the other has no corner either.
  const first = drawn.every((kind) => kind.first);
  const last = drawn.every((kind) => kind.last);
  return drawn.map(({ tone }, i) => {
    const isUpper = !isHalf || i === 0;
    const isLower = !isHalf || i === 1;
    return (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: two halves have nothing but their place
        key={i}
        data-slot="year-calendar-fill"
        className={cn(
          "absolute -z-10 bg-[color-mix(in_oklab,var(--glowyx-tone)_calc(20%_+_10%_*_var(--glow-dark,0)),transparent)] [print-color-adjust:exact]",
          tones[tone],
          // Forced colours take the fill away, and the lines say where a band runs.
          "forced-colors:border-[CanvasText]",
          isUpper ? "top-px forced-colors:border-t" : "top-1/2",
          isLower ? "bottom-px forced-colors:border-b" : "bottom-1/2",
          first ? "start-px" : "start-0",
          last ? "end-px" : "end-0",
          first && isUpper && "rounded-ss-(--glowyx-year-calendar-corner)",
          first && isLower && "rounded-es-(--glowyx-year-calendar-corner)",
          last && isUpper && "rounded-se-(--glowyx-year-calendar-corner)",
          last && isLower && "rounded-ee-(--glowyx-year-calendar-corner)",
        )}
      />
    );
  });
}

const chosenClasses = [
  "bg-(--glowyx-year-calendar-fill,--theme(--color-primary)) text-primary-foreground [print-color-adjust:exact]",
  "shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--glowyx-year-calendar-fill,--theme(--color-primary))_calc(var(--glow-dark,0)*75%),transparent)]",
  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
].join(" ");

const range = {
  start: "start-1/2 end-0",
  middle: "inset-x-0",
  end: "start-0 end-1/2",
};

interface DayCellProps {
  day: Day;
  interactive: boolean;
  selectable: boolean;
}

function DayCell({ day, interactive, selectable }: DayCellProps) {
  const { date, text, name, hint, kinds, chosen, preview } = day;
  const isFilled = chosen !== undefined && chosen !== "middle" && !preview;
  const signed = kinds.filter((kind) => kind.signed).slice(0, 3);
  return (
    <td
      data-slot="year-calendar-day"
      data-date={date}
      data-today={day.today ? "" : undefined}
      data-weekend={day.weekend ? "" : undefined}
      data-selected={isFilled ? "" : undefined}
      data-unavailable={day.unavailable ? "" : undefined}
      aria-label={name}
      aria-current={day.today ? "date" : undefined}
      {...(interactive && {
        role: "gridcell",
        tabIndex: day.tab ? 0 : -1,
        // "Not selected" would promise a choice where a press only opens something.
        "aria-selected": selectable ? chosen !== undefined && !preview : undefined,
        "aria-disabled": day.unavailable || undefined,
      })}
      className={cn(
        "relative isolate h-(--glowyx-year-calendar-day) p-0 text-center tabular-nums",
        // A day that gets the focus must not lie under the heading, which stays at the top.
        "scroll-mt-(--glowyx-year-calendar-clear)",
        interactive &&
          "cursor-(--glowyx-cursor-action,pointer) rounded-(--glowyx-year-calendar-corner) focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        interactive &&
          !isFilled &&
          "hover:not-aria-disabled:ring-1 hover:not-aria-disabled:ring-input",
        "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
      )}
      suppressHydrationWarning
    >
      {chosen && chosen !== "selected" && (
        <span
          data-slot="year-calendar-range"
          className={cn(
            "absolute inset-y-0 -z-20 border-(color:--glowyx-year-calendar-fill,--theme(--color-primary))/60 border-y bg-(--glowyx-year-calendar-fill,--theme(--color-primary))/12 forced-colors:border-[Highlight]",
            preview && "border-dashed",
            range[chosen],
          )}
        />
      )}
      <Fills kinds={kinds} />
      <span
        data-slot="year-calendar-number"
        title={hint}
        className={cn(
          "flex size-full items-center justify-center rounded-(--glowyx-year-calendar-corner)",
          day.weekend && kinds.length === 0 && "text-muted-foreground",
          day.today &&
            "font-semibold text-primary ring-1 ring-primary ring-inset forced-colors:border",
          day.unavailable &&
            "text-muted-foreground opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
          day.unavailable && !day.beyond && "line-through",
          isFilled && chosenClasses,
        )}
        suppressHydrationWarning
      >
        {text}
      </span>
      {signed.length > 0 && (
        <span
          data-slot="year-calendar-signs"
          className="pointer-events-none absolute inset-x-0 bottom-0.75 flex items-center justify-center gap-0.5"
        >
          {signed.map(({ tone }, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: signs of one tone are alike
              key={i}
              data-slot="year-calendar-sign"
              className={cn(
                "shrink-0 [print-color-adjust:exact]",
                isFilled ? "[--glowyx-tone:var(--primary-foreground)]" : tones[tone],
                "forced-colors:forced-color-adjust-none forced-colors:[--glowyx-tone:currentColor]",
                signs[tone],
              )}
            />
          ))}
        </span>
      )}
    </td>
  );
}

interface MonthProps {
  title: string;
  /** With its year, for the table. */
  label: string;
  heads: readonly { short: string; long: string }[];
  /** `null` is a place without a day. */
  weeks: readonly (readonly (Day | null)[])[];
  interactive: boolean;
  selection: "none" | "single" | "range";
  disabled: boolean;
  busy: boolean;
  /** Its name is a button. The calendar listens to it. */
  pressable: boolean;
  /** All of the above as one text. */
  look: string;
}

/**
 * One month. It is drawn again only when something in it looks or reads differently, so that a page
 * with a year on it stays quick while somebody types beside it.
 */
const Month = memo(
  function Month({
    title,
    label,
    heads,
    weeks,
    interactive,
    selection,
    disabled,
    busy,
    pressable,
  }: MonthProps) {
    return (
      <div
        data-slot="year-calendar-month"
        className="relative isolate min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+2.5rem)] break-inside-avoid"
      >
        {busy && (
          <span
            data-slot="year-calendar-busy"
            // Behind the days, which can be read all the while.
            className="absolute inset-x-0 top-7 bottom-0 -z-10 animate-pulse rounded-md bg-muted motion-reduce:animate-none"
          />
        )}
        <div data-slot="year-calendar-month-title" className="mb-1 font-medium text-sm">
          {pressable ? (
            <button
              type="button"
              data-slot="year-calendar-month-button"
              data-month={weeks.flat().find(Boolean)?.date.slice(0, 7)}
              aria-label={label}
              disabled={disabled}
              className="min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm px-1 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:cursor-(--glowyx-cursor-disabled,not-allowed)"
            >
              {title}
            </button>
          ) : (
            <span
              data-slot="year-calendar-month-name"
              className="inline-block min-h-6 px-1"
              suppressHydrationWarning
            >
              {title}
            </span>
          )}
        </div>
        <table
          data-slot="year-calendar-grid"
          aria-label={label}
          aria-busy={busy || undefined}
          {...(interactive && {
            role: "grid",
            "aria-disabled": disabled || undefined,
            "aria-multiselectable": selection === "range" || undefined,
          })}
          className="w-full table-fixed border-collapse"
          suppressHydrationWarning
        >
          <thead data-slot="year-calendar-weekdays">
            <tr data-slot="year-calendar-weekdays-row">
              {heads.map(({ short, long }) => (
                <th
                  key={long}
                  scope="col"
                  abbr={long}
                  aria-label={long}
                  data-slot="year-calendar-weekday"
                  className="h-6 p-0 text-center font-normal text-muted-foreground"
                  suppressHydrationWarning
                >
                  {short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody data-slot="year-calendar-weeks">
            {weeks.map((week, row) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a week has its place in the month
              <tr key={row} data-slot="year-calendar-week">
                {week.map((day, column) =>
                  day ? (
                    <DayCell
                      key={day.date}
                      day={day}
                      interactive={interactive}
                      selectable={selection !== "none"}
                    />
                  ) : (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: an empty place is only a place
                      key={column}
                      data-slot="year-calendar-gap"
                      className="h-(--glowyx-year-calendar-day) p-0"
                    />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
  (last, next) => last.look === next.look,
);

/** The year is always one of this calendar, also inside a provider with another kind of months. */
const gregorian = { id: "gregory", monthOf, daysOfMonth, addMonths, addYears };
const pad = (value: number, length = 2) => String(value).padStart(length, "0");
const listOf = <T,>(value: T | readonly T[] | null | undefined): readonly T[] =>
  value ? (Array.isArray(value) ? value : [value as T]) : [];

/**
 * A year in twelve small months, with its days marked by kind. Name it with an `aria-label`. Every
 * other prop goes to the frame.
 */
export const YearCalendar = forwardRef<HTMLDivElement, YearCalendarProps>(function YearCalendar(
  {
    year: ownYear,
    defaultYear,
    onYearChange,
    startMonth: ownStart = 1,
    marks,
    spans = [],
    selection = "none",
    value,
    defaultValue,
    onValueChange,
    acrossDisabled = false,
    legend = false,
    size = "md",
    scrollToToday = false,
    loading = false,
    onDayPress,
    onMonthPress,
    min,
    max,
    isDateDisabled,
    disabled = false,
    locale: ownLocale,
    timeZone,
    weekStartsOn: ownWeekStart,
    weekend: ownWeekend,
    now,
    labels,
    onBlur,
    onMouseDown,
    className,
    ...props
  },
  forwardedRef,
) {
  const settings = useDateSettings({
    locale: ownLocale,
    timeZone,
    weekStartsOn: ownWeekStart,
    weekend: ownWeekend,
    now,
    labels,
  });
  const { locale, weekStartsOn, weekend } = settings;
  const words = {
    ...english,
    ...(settings.labels as DateLabels & Partial<YearCalendarLabels>),
  };
  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  const startMonth = Math.min(Math.max(Math.trunc(ownStart) || 1, 1), 12);
  const yearWith = (date: PlainDate | PlainMonth) =>
    Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < startMonth ? 1 : 0);

  const [chosen, setChosen] = useControllableState<PlainDate | DateRange | null>({
    value,
    defaultValue: defaultValue ?? null,
    onValueChange: onValueChange as ((value: PlainDate | DateRange | null) => void) | undefined,
  });
  const whole: DateRange =
    typeof chosen === "string"
      ? { start: chosen, end: chosen }
      : orderDateRange(chosen ?? { start: null, end: null });
  /** The first day of a range whose last one isn't chosen yet. */
  const [anchor, setAnchor] = useState<PlainDate | null>(null);
  const [highlighted, setHighlighted] = useState<PlainDate | null>(null);
  const { announce, region } = useAnnounce();

  const chosenDay = whole.start ?? whole.end;
  const [shownYear, setShownYear] = useState<number | null>(
    () => defaultYear ?? (chosenDay ? yearWith(chosenDay) : null),
  );
  // A day chosen from outside brings its year along.
  const key = `${whole.start} ${whole.end}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    // What was begun belongs to the value before.
    setAnchor(null);
    if (chosenDay && !(whole.end && shownYear === yearWith(whole.end))) {
      setShownYear(yearWith(chosenDay));
    }
  }
  const year = ownYear ?? shownYear ?? (today ? yearWith(clampDate(today, min, max)) : null);
  const first = year === null ? null : `${pad(year, 4)}-${pad(startMonth)}`;
  const showYear = (next: number) => {
    if (next === year) return;
    setShownYear(next);
    onYearChange?.(next);
  };

  const interactive = selection !== "none" || onDayPress !== undefined;
  const press = (date: PlainDate) => {
    onDayPress?.(date);
    if (selection === "single") setChosen(date);
    if (selection !== "range") return;
    if (anchor === null) {
      setAnchor(date);
      announce(words.chooseEnd(formatDate(date, { locale, dateStyle: "long" })));
    } else {
      setAnchor(null);
      const { start, end } = orderDateRange({ start: anchor, end: date });
      setChosen({ start, end });
      if (start && end) {
        const long = (date: PlainDate) => formatDate(date, { locale, dateStyle: "long" });
        announce(words.range(long(start), long(end)));
      }
    }
  };

  /** How far one can go from the first day before a day is in the way, looked up as far as asked. */
  const walls = new Map<1 | -1, { at: PlainDate; isWall: boolean }>();
  const isBehindWall = (from: PlainDate, date: PlainDate) => {
    const by = date > from ? 1 : -1;
    const isBefore = (a: PlainDate, b: PlainDate) => (by > 0 ? a < b : a > b);
    const seen = walls.get(by) ?? { at: from, isWall: false };
    while (!seen.isWall && isBefore(addDays(seen.at, by), date)) {
      seen.at = addDays(seen.at, by);
      seen.isWall = matchesDate(seen.at, isDateDisabled);
    }
    walls.set(by, seen);
    return seen.isWall && isBefore(seen.at, date);
  };
  const isRuledOut = (date: PlainDate) =>
    matchesDate(date, isDateDisabled) ||
    (anchor !== null &&
      !acrossDisabled &&
      isDateDisabled !== undefined &&
      isBehindWall(anchor, date));
  const isUnavailable = (date: PlainDate) => clampDate(date, min, max) !== date || isRuledOut(date);

  // It holds the limits, the day with the focus, the keys and the buttons of the header. The days are
  // drawn here: twelve months of buttons with a listener each are slow.
  const calendar = useCalendarMonths({
    locale,
    timeZone: settings.timeZone,
    weekStartsOn,
    weekend,
    labels,
    now,
    system: gregorian,
    today: today ?? undefined,
    month: first ?? undefined,
    months: 12,
    step: 12,
    min,
    max,
    isDateDisabled: isRuledOut,
    disabled,
    selected: chosenDay,
    onDayPress: press,
    onDayHighlight: setHighlighted,
    onMonthChange: (next, { reason }) => {
      if (year === null || first === null) return;
      if (reason === "next") showYear(year + 1);
      else if (reason === "previous") showYear(year - 1);
      // Of twelve months that end with the day, the last one.
      else showYear(yearWith(next > first ? addMonths(next, 11) : next));
    },
  });
  const frame = calendar.ref as RefObject<HTMLDivElement>;
  useImperativeHandle(forwardedRef, () => frame.current as HTMLDivElement, [frame]);

  const hasScrolled = useRef(false);
  useEffect(() => {
    // The day is on the page once the browser knows it.
    if (!scrollToToday || hasScrolled.current || !today || !first) return;
    hasScrolled.current = true;
    const month = frame.current
      ?.querySelector("[data-today]")
      ?.closest<HTMLElement>("[data-slot=year-calendar-month]");
    const columns = month?.parentElement && getComputedStyle(month.parentElement);
    // jsdom has no scrollIntoView.
    if (columns && !columns.gridTemplateColumns.includes(" ")) month?.scrollIntoView?.();
  }, [scrollToToday, today, first, frame]);

  const drawn: DateRange =
    anchor === null
      ? whole
      : orderDateRange({
          start: anchor,
          end: highlighted && !isUnavailable(highlighted) ? highlighted : anchor,
        });

  /** Writing a date takes longer than all the rest of a day, so each is written once. */
  const names = useMemo(() => ({ locale, of: new Map<PlainDate, string>() }), [locale]).of;
  const nameOf = (date: PlainDate) => {
    const known = names.get(date);
    if (known) return known;
    const parts = { weekday: "long", day: "numeric", month: "long" } as const;
    const name = formatDate(date, { locale, parts });
    names.set(date, name);
    return name;
  };
  const figures = useMemo(() => {
    const { format } = new Intl.NumberFormat(locale);
    return Array.from({ length: 32 }, (_, day) => format(day));
  }, [locale]);

  const counted = new Map<string, CalendarMark & { count: number }>();
  const dayOf = (date: PlainDate, column: number): Day => {
    const kinds: Kind[] = [];
    const said: string[] = [];
    const ofDay = new Set<string>();
    const add = ({ tone, label, name }: YearCalendarMark, kind: Omit<Kind, "tone">) => {
      const key = `${tone} ${label}`;
      const text = name ? `${label}: ${name}` : label;
      if (!said.includes(text)) said.push(text);
      if (ofDay.has(key)) return;
      ofDay.add(key);
      const known = counted.get(key) ?? { tone, label, count: 0 };
      known.count += 1;
      counted.set(key, known);
      kinds.push({ tone, ...kind });
    };
    // Bands first: the upper half of a day goes on into the band beside it.
    for (const span of spans) {
      if (date < span.start || date > span.end) continue;
      const isFirst = date === span.start;
      add(span, { first: isFirst, last: date === span.end, signed: isFirst });
    }
    for (const mark of listOf(marks?.(date))) {
      add(mark, { first: true, last: true, signed: true });
    }

    const isToday = date === today;
    const unavailable = interactive && isUnavailable(date);
    const { start, end } = drawn;
    const isIn = Boolean(start && end && date >= start && date <= end);
    const at =
      !isIn && date !== start && date !== end
        ? undefined
        : start === end || !start || !end
          ? "selected"
          : date === start
            ? "start"
            : date === end
              ? "end"
              : "middle";
    const preview = anchor !== null && date !== anchor && at !== undefined;
    const isRange = selection === "range";
    const state = [
      isToday && words.today,
      at && !preview && (at === "middle" || !isRange ? words.selected : null),
      isRange && !preview && at && date === (anchor ?? start) && words.rangeStart,
      isRange && !preview && at && date === end && anchor === null && words.rangeEnd,
      ...said,
      unavailable && words.unavailable,
    ].filter(Boolean);
    return {
      date,
      text: figures[Number(date.slice(8))] ?? "",
      // A day to read needs no more than its number, under the name of its month and its weekday.
      name: interactive || state.length > 0 ? [nameOf(date), ...state].join(", ") : undefined,
      hint: said.length > 0 ? said.join(", ") : undefined,
      kinds,
      today: isToday,
      weekend: weekend.includes(((weekStartsOn + column) % 7) as Weekday),
      unavailable,
      beyond: clampDate(date, min, max) !== date,
      tab: !disabled && date === calendar.focusedDate,
      chosen: at,
      preview,
    };
  };

  const heads = useMemo(() => {
    const long = weekdayNames(locale, "long", weekStartsOn);
    const short = weekdayNames(locale, "narrow", weekStartsOn);
    return long.map((long, i) => ({ long, short: short[i] ?? "" }));
  }, [locale, weekStartsOn]);

  const blank = Array.from({ length: 6 }, () => Array<null>(7).fill(null));
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = first && addMonths(first, i);
    const parts = { month: "long" } as const;
    // The server may not know the year yet. It knows the names of the months.
    const title = formatDate(month ?? `2000-${pad(((startMonth - 1 + i) % 12) + 1)}`, {
      locale,
      parts,
    });
    const weeks = month
      ? calendar
          .weeksOf(month)
          .map((week) =>
            week.map((date, column) => (monthOf(date) === month ? dayOf(date, column) : null)),
          )
      : [];
    const own = {
      title,
      label: month ? calendar.monthLabel(month) : title,
      heads,
      // Always six weeks, so that three rows of months stay in line.
      weeks: [...weeks, ...blank.slice(weeks.length)],
      interactive,
      selection,
      disabled,
      busy: loading || !month,
      pressable: onMonthPress !== undefined && month !== null,
    };
    return { own, look: JSON.stringify(own) };
  });

  const yearText = (year: number) =>
    formatDate(`${pad(year, 4)}-01-01`, { locale, parts: { year: "numeric" } });
  const yearLabel =
    year === null
      ? ""
      : startMonth === 1
        ? yearText(year)
        : `${yearText(year)}–${yearText(year + 1)}`;

  /** The one listener for all days: what the event is about, and what the calendar does with it. */
  const dayAt = (event: SyntheticEvent) => {
    const { date } = (event.target as Element).closest<HTMLElement>("[data-date]")?.dataset ?? {};
    return interactive && !disabled && date ? calendar.getDayProps(date, monthOf(date)) : null;
  };
  const steps = [
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    { ...calendar.previous, Icon: ChevronLeftIcon },
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    { ...calendar.next, Icon: ChevronRightIcon },
  ];

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out like this
    <div
      ref={frame}
      role="group"
      aria-label={yearLabel || undefined}
      data-slot="year-calendar"
      data-size={size}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        "@container relative min-w-0 text-foreground",
        // Both once here, as three years have 1,095 days, and each would carry all of it.
        "[--glowyx-year-calendar-clear:calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+3.5rem)]",
        "[--glowyx-year-calendar-corner:var(--glowyx-year-calendar-radius,--theme(--radius-md))]",
        "data-disabled:opacity-50 forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
        sizes[size].root,
        className,
      )}
      onBlur={(event) => {
        onBlur?.(event);
        const { currentTarget, relatedTarget, target } = event;
        const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
        // Somebody who looks something up in another window comes back to a range that is half chosen.
        if (!currentTarget.contains(relatedTarget) && activeElement !== target) setAnchor(null);
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        const pressed = (event.target as Element).closest<HTMLElement>("button, [tabindex]");
        if (anchor === null || event.defaultPrevented || pressed?.matches("[data-date]")) return;
        // Safari gives a pressed button no focus, and a press between two days takes it from the
        // calendar. Neither is leaving it, which would give up the first day.
        event.preventDefault();
        if (pressed && event.currentTarget.contains(pressed)) pressed.focus();
      }}
      {...props}
    >
      <div
        data-slot="year-calendar-header"
        className={cn(
          "mb-2 flex min-h-8 flex-wrap items-center justify-between gap-2 bg-(--glowyx-year-calendar-surface,var(--background)) print:static",
          // In one or two columns the months are longer than a phone, and all look the same.
          "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-20 @min-[41rem]:static",
        )}
      >
        <span
          data-slot="year-calendar-year"
          className="px-1 font-semibold text-base tabular-nums"
          suppressHydrationWarning
        >
          {yearLabel}
        </span>
        <span data-slot="year-calendar-steps" className="flex shrink-0 print:hidden">
          {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
          {steps.map(({ label, disabled: isLast, go, Icon }) => (
            <Button
              key={label}
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              disabled={isLast}
              // The last press switches the button off, and it keeps the focus.
              focusableWhenDisabled={!disabled}
              onClick={go}
            >
              <Icon
                data-slot="year-calendar-step-icon"
                aria-hidden="true"
                className="rtl:rotate-180"
              />
            </Button>
          ))}
        </span>
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the days in it have the roles and the focus */}
      <div
        data-slot="year-calendar-months"
        className={cn(
          "grid print:grid-cols-4! print:gap-x-4! print:[--glowyx-year-calendar-day:1.4rem]!",
          sizes[size].months,
        )}
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          const month = (event.target as Element).closest<HTMLElement>("[data-month]");
          if (month?.dataset.month) onMonthPress?.(month.dataset.month);
          dayAt(event)?.onClick(event as unknown as MouseEvent<HTMLButtonElement>);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          const day = dayAt(event);
          if (!day) return;
          if (event.key === "Escape" && anchor !== null) {
            // A popup around the calendar closes with the next one.
            event.stopPropagation();
            setAnchor(null);
          } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) day.onClick(event as unknown as MouseEvent<HTMLButtonElement>);
          } else day.onKeyDown(event as unknown as KeyboardEvent<HTMLButtonElement>);
        }}
        onFocus={(event: FocusEvent<HTMLDivElement>) => dayAt(event)?.onFocus()}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHighlighted(null);
        }}
        onPointerOver={(event) => {
          const day = event.pointerType !== "touch" && dayAt(event);
          // Between two months it stays as it was.
          if (anchor !== null && day) setHighlighted(day["data-date"]);
        }}
        onPointerLeave={() => setHighlighted(null)}
      >
        {months.map(({ own, look }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the places stay while the year changes
          <Month key={i} {...own} look={look} />
        ))}
      </div>
      {legend && counted.size > 0 && (
        <CalendarLegend
          className="mt-4 px-1"
          locale={locale}
          items={[...counted.values()].map(({ count, ...item }) =>
            loading ? item : { ...item, count },
          )}
        />
      )}
      <span aria-live="polite" data-slot="year-calendar-status" className="sr-only">
        {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
        {calendar.message && yearLabel}
      </span>
      {region}
    </div>
  );
});
