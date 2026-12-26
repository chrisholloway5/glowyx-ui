/**
 * What a PeriodStepper works out, and what it tells its parts. The PeriodStepperPicker has a file of its own,
 * so that an app without it loads no calendar. Only client components import this, so it has no "use client"
 * of its own.
 */
import {
  createContext,
  type ReactElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../hooks/use-controllable-state.js";
import {
  type DateSettings,
  type UseDateSettingsReturn,
  useDateSettings,
} from "../hooks/use-date-settings.js";
import { useDebouncedCallback } from "../hooks/use-debounced-callback.js";
import { useToday } from "../hooks/use-now.js";
import { formatDate, formatDateRange } from "./date-format.js";
import {
  type DatePeriodSettings,
  type PeriodDates,
  type PeriodUnit,
  type PeriodValue,
  periodOf,
  periodRange,
  shiftPeriod,
} from "./date-periods.js";
import { addDays, addMonths, clampDate, daysBetween, type PlainDate } from "./date-utils.js";

export interface PeriodStepperLabels {
  /** The name of the group. Default "Period". */
  period: string;
  /** What the button back is called. The period stands behind it: "Previous month, November 2026". */
  previous: (unit: PeriodUnit) => string;
  /** The same for the button on. Default "Next month". */
  next: (unit: PeriodUnit) => string;
  /** The present period. Default "Today", "This week", "This month", "This quarter" or "This year". */
  thisPeriod: (unit: PeriodUnit) => string;
  /** The name of the choice of units. Default "Show by". */
  unit: string;
  /** Default "Day", "Week", "Month", "Quarter" and "Year". */
  units: Record<PeriodUnit, string>;
  /** The present period with `showPartial`. Default "December 2026 so far". */
  soFar: (period: string) => string;
  /** A week, in front of its dates. Default "Week 52". */
  week: (week: number) => string;
  /** Default "Q4 2026", and "Q4" in the grid of a PeriodStepperPicker, which has the year above it. */
  quarter: (quarter: number, year?: string) => string;
  /** A year that doesn't begin in January. Default "2026/27". */
  fiscalYear: (first: string, last: string) => string;
  /** The name of a PeriodStepperPicker. Default "Change month, December 2026". */
  change: (unit: PeriodUnit, period: string) => string;
  /** The name of its popup. Default "Choose a month". */
  choose: (unit: PeriodUnit) => string;
}

const english = {
  period: "Period",
  previous: (unit) => `Previous ${unit}`,
  next: (unit) => `Next ${unit}`,
  unit: "Show by",
  units: { day: "Day", week: "Week", month: "Month", quarter: "Quarter", year: "Year" },
  soFar: (period) => `${period} so far`,
  quarter: (quarter, year) => (year ? `Q${quarter} ${year}` : `Q${quarter}`),
  fiscalYear: (first, last) => `${first}/${last.slice(-2)}`,
  change: (unit, period) => `Change ${unit}, ${period}`,
  choose: (unit) => `Choose a ${unit}`,
} satisfies Partial<PeriodStepperLabels>;

export interface PeriodStepperChangeDetails extends PeriodDates {
  /**
   * What was pressed: an arrow, the way back to the present, another unit, or a period in the calendar of a
   * PeriodStepperPicker.
   */
  reason: "previous" | "next" | "today" | "unit" | "picker";
  /** The press. With `hrefFor`, `preventDefault()` on it keeps the browser on the page. */
  event: Event;
}

/** What a PeriodStepper goes by. */
export interface PeriodStepperOptions
  extends Pick<DateSettings, "locale" | "timeZone" | "now">,
    Pick<DatePeriodSettings, "minimalDays" | "fiscalYearStart"> {
  /** What one step is, when you keep it yourself. */
  unit?: PeriodUnit | undefined;
  /** What one step is at the start. Default `"month"`. */
  defaultUnit?: PeriodUnit | undefined;
  /** Runs with another unit, before `onValueChange` runs with the period in it. */
  onUnitChange?: ((unit: PeriodUnit) => void) | undefined;
  /** Offers these units to choose from. */
  units?: readonly PeriodUnit[] | undefined;
  /**
   * The period, when you keep it yourself: "2026-12-24", "2026-W52", "2026-12", "2026-Q4" or "2026". A day
   * counts as the week or month that it is in. `null` is the present one.
   */
  value?: PeriodValue | null | undefined;
  /** The period at the start. Default: the present one. */
  defaultValue?: PeriodValue | null | undefined;
  /** Runs at every step. `details` has the first and the last day, what was pressed, and the press. */
  onValueChange?: ((value: PeriodValue, details: PeriodStepperChangeDetails) => void) | undefined;
  /** Runs once, 300 ms after the last of several quick steps: the time to load something. */
  onValueCommitted?: ((value: PeriodValue, dates: PeriodDates) => void) | undefined;
  /**
   * The first period that can be reached, as a day, a month or the like, or `"today"`. The one that a day is
   * in counts whole.
   */
  min?: PeriodValue | "today" | null | undefined;
  /** The last one, in the same way. */
  max?: PeriodValue | "today" | null | undefined;
  /** The address of a period. It turns the buttons into links. */
  hrefFor?: ((value: PeriodValue) => string) | undefined;
  /** Draws those links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: ((link: { href: string; value: PeriodValue }) => ReactElement) | undefined;
  /** Writes a period in your own way. */
  format?: ((value: PeriodValue, dates: PeriodDates) => string) | undefined;
  /** Says of the present period that it isn't over: "December 2026 so far". Default `false`. */
  showPartial?: boolean | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Round arrows beside the period, or all three in one outline. Default `"plain"`. */
  variant?: "plain" | "joined" | undefined;
  /** Takes everything out of use. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * The first day of a week, 0 (Sunday) to 6. Default 1, as in ISO weeks, whatever the language: "2026-W52"
   * means the same week for everybody then.
   */
  weekStartsOn?: DateSettings["weekStartsOn"] | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof PeriodStepperLabels]?: PeriodStepperLabels[Name] | undefined }
    | undefined;
}

export interface PeriodStepperState extends Pick<PeriodStepperOptions, "hrefFor" | "renderLink"> {
  size: "sm" | "md" | "lg";
  disabled: boolean;
  unit: PeriodUnit;
  units: readonly PeriodUnit[];
  /** `null` until today is known, where nobody has said another. */
  value: PeriodValue | null;
  previous: PeriodValue | null;
  next: PeriodValue | null;
  /** The one that today is in. `null` until that is known, and when `min` and `max` rule it out. */
  present: PeriodValue | null;
  /** Whether it is known by now what today is. */
  isAwake: boolean;
  isJoined: boolean;
  /** The period in words. */
  text: string;
  /** One below the other: those that need the most room. */
  widest: string;
  write: (value: PeriodValue) => string;
  datesOf: (value: PeriodValue) => PeriodDates;
  /** One further, from what was asked for last. */
  step: (count: 1 | -1, event: Event) => void;
  /** Goes to a period that somebody has pressed. */
  goTo: (value: PeriodValue, reason: PeriodStepperChangeDetails["reason"], event: Event) => void;
  changeUnit: (unit: PeriodUnit, event: Event) => void;
  /** What the period becomes in another unit. */
  inUnit: (unit: PeriodUnit) => PeriodValue | null;
  /** The first and the last day that can be reached. */
  first: PlainDate | null;
  last: PlainDate | null;
  periods: DatePeriodSettings;
  settings: UseDateSettingsReturn;
  words: PeriodStepperLabels;
}

export const PeriodStepperContext = createContext<PeriodStepperState | null>(null);

export function usePeriodStepper(part: string): PeriodStepperState {
  const stepper = useContext(PeriodStepperContext);
  if (!stepper) throw new Error(`Glowyx UI: ${part} must be inside a PeriodStepper.`);
  return stepper;
}

/** What a period is one of. Its form tells: "2026-12-24", "2026-W52", "2026-12", "2026-Q4" or "2026". */
function unitOf(value: PeriodValue): PeriodUnit {
  if (value.length === 4) return "year";
  if (value.includes("W")) return "week";
  if (value.includes("Q")) return "quarter";
  return value.length === 7 ? "month" : "day";
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const said = new Set<string>();

/** The value, or `null` for a text that is no period, as one from an old address may be. */
function readPeriod(value: PeriodValue | null, periods: DatePeriodSettings): PeriodValue | null {
  if (value === null) return null;
  try {
    periodRange(value, periods);
    return value;
  } catch (reason) {
    if (!said.has(value)) {
      said.add(value);
      try {
        if (process.env.NODE_ENV === "production") return null;
      } catch {
        // No bundler, so no process: nobody is developing here.
        return null;
      }
      console.error(
        `Glowyx UI: a Period Stepper shows the present, as ${(reason as Error).message}.`,
      );
    }
    return null;
  }
}

const monthsOf = (date: PlainDate) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

/**
 * The day that somebody means who looks at a period: the one they were on, as far away as the period is by
 * now, so that 31 March is 28 February a month before and 31 March again on the way back. Without one it is
 * today, or the first day when today isn't in it.
 */
function dayIn(
  value: PeriodValue,
  periods: DatePeriodSettings,
  today: PlainDate | null,
  origin: PlainDate | null,
): PlainDate {
  const { start, end } = periodRange(value, periods);
  if (!origin) return today && today >= start && today <= end ? today : start;
  const unit = unitOf(value);
  const from = periodRange(periodOf(origin, unit, periods), periods).start;
  return unit === "day" || unit === "week"
    ? addDays(origin, daysBetween(from, start))
    : addMonths(origin, monthsOf(start) - monthsOf(from));
}

/** A period as people write it: "December 2026", "Week 52, 21–27 Dec 2026", "Q4 2026/27". */
function writePeriod(
  value: PeriodValue,
  periods: DatePeriodSettings,
  locale: Intl.LocalesArgument,
  words: PeriodStepperLabels,
): string {
  const unit = unitOf(value);
  if (unit === "month") return formatDate(value, { locale, dateStyle: "long" });
  if (unit === "week") {
    const dates = formatDateRange(periodRange(value, periods), { locale });
    return `${words.week(Number(value.slice(-2)))}, ${dates}`;
  }
  if (unit === "day") {
    const parts = { weekday: "short", day: "numeric", month: "long", year: "numeric" } as const;
    return formatDate(value, { locale, parts });
  }
  const writeYear = (year: string) =>
    formatDate(`${year}-01`, { locale, parts: { year: "numeric" } });
  const first = value.slice(0, 4);
  const year =
    (periods.fiscalYearStart ?? 1) === 1
      ? writeYear(first)
      : words.fiscalYear(writeYear(first), writeYear(shiftPeriod(first, 1)));
  return unit === "year" ? year : words.quarter(Number(value.slice(-1)), year);
}

const upTo = (count: number) => Array.from({ length: count }, (_, i) => i);

/**
 * The longest texts of a year, one below the other: the place that the label holds. Any year does, as all
 * digits are as wide. The first and the last week of this one have days of two years.
 */
function widestOf(
  unit: PeriodUnit,
  periods: DatePeriodSettings,
  write: (value: PeriodValue) => string,
): string {
  const months = upTo(12).map((month) => `2026-${String(month + 1).padStart(2, "0")}`);
  const values: Record<PeriodUnit, () => PeriodValue[]> = {
    // Each weekday in each month, all of them with two digits.
    day: () => months.flatMap((month) => upTo(7).map((day) => `${month}-${20 + day}`)),
    week: () => {
      const first = periodOf("2026-01-01", "week", periods);
      return upTo(53).map((count) => shiftPeriod(first, count, periods));
    },
    month: () => months,
    quarter: () => upTo(4).map((quarter) => `2026-Q${quarter + 1}`),
    year: () => ["2026"],
  };
  const texts = values[unit]().map(write);
  // One that is three letters shorter isn't the widest.
  const least = Math.max(...texts.map((text) => text.length)) - 2;
  return [...new Set(texts.filter((text) => text.length >= least))].join("\n");
}

const everyUnit = ["day", "week", "month", "quarter", "year"] as const;

/** How long quick presses go on from what was asked for, while the owner is on the way to it. */
const PATIENCE = 1000;

/** Which period is shown, where one can go from there, and how it is written. */
export function usePeriodSteps(options: PeriodStepperOptions): PeriodStepperState {
  const { value: ownValue, onValueChange, onValueCommitted, min, max, format } = options;
  const { showPartial = false, weekStartsOn, minimalDays, fiscalYearStart, labels } = options;
  const settings = useDateSettings({
    locale: options.locale,
    timeZone: options.timeZone,
    now: options.now,
    labels: labels as DateSettings["labels"],
  });
  const { locale } = settings;
  const words = useMemo<PeriodStepperLabels>(
    () => ({
      ...english,
      thisPeriod: (unit) => (unit === "day" ? settings.labels.today : `This ${unit}`),
      // A DateSettingsProvider may have some of these words as well.
      ...(settings.labels as Pick<PeriodStepperLabels, "week">),
    }),
    [settings],
  );
  const periods = useMemo(
    () => ({ weekStartsOn, minimalDays, fiscalYearStart }),
    [weekStartsOn, minimalDays, fiscalYearStart],
  );

  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  // Not today itself: a page that is open at midnight would change its month, and nobody would be told.
  const [began, setBegan] = useState(today);
  if (!began && today) setBegan(today);

  const [unit, setUnit] = useControllableState({
    value: options.unit,
    defaultValue: options.defaultUnit ?? "month",
    onValueChange: options.onUnitChange,
    name: "unit",
  });
  const [kept, setKept] = useState(options.defaultValue ?? null);
  /** The day somebody was on before they changed the unit. */
  const [origin, setOrigin] = useState<PlainDate | null>(null);
  const given =
    readPeriod(ownValue === undefined ? kept : ownValue, periods) ??
    (began && periodOf(began, unit, periods));

  const datesOf = (value: PeriodValue) => periodRange(value, periods);
  const toUnit = (value: PeriodValue) =>
    unitOf(value) === unit ? value : periodOf(dayIn(value, periods, today, origin), unit, periods);
  const value = given && toUnit(given);

  const limit = (at: PeriodValue | null | undefined, side: keyof PeriodDates) => {
    // Until today is known, there is no way beyond what is shown.
    if (at === "today") return today ?? (value && datesOf(value)[side]);
    return at ? datesOf(at)[side] : null;
  };
  const first = limit(min, "start");
  const last = limit(max, "end");
  const isBefore = (value: PeriodValue) => Boolean(first && datesOf(value).end < first);
  const isAfter = (value: PeriodValue) => Boolean(last && datesOf(value).start > last);
  /** The period beside another, if one may go there. From beyond a limit there is a way back. */
  const beside = (value: PeriodValue, count: 1 | -1) => {
    const next = shiftPeriod(value, count, periods);
    return next === value || (count > 0 ? isAfter(next) : isBefore(next)) ? null : next;
  };
  const dayOf = (value: PeriodValue) =>
    clampDate(dayIn(value, periods, today, origin), first, last);

  /**
   * What was asked for last. A router takes its time to bring another value, and the next press has to go on
   * from the one before, also when it leads back to what is still shown.
   */
  const asked = useRef<{ value: PeriodValue; at: number } | null>(null);
  const latest = () =>
    asked.current && Date.now() - asked.current.at < PATIENCE ? asked.current.value : given;
  const commit = useDebouncedCallback((value: PeriodValue, dates: PeriodDates) => {
    onValueCommitted?.(value, dates);
  }, 300);
  const change: PeriodStepperState["goTo"] = (next, reason, event) => {
    const dates = datesOf(next);
    asked.current = { value: next, at: Date.now() };
    setKept(next);
    onValueChange?.(next, { ...dates, reason, event });
    commit(next, dates);
  };

  const write = useCallback(
    (value: PeriodValue) =>
      format
        ? format(value, periodRange(value, periods))
        : writePeriod(value, periods, locale, words),
    [format, periods, locale, words],
  );
  const widest = useMemo(
    () =>
      widestOf(unit, periods, (value) => (showPartial ? words.soFar(write(value)) : write(value))),
    [unit, periods, write, showPartial, words],
  );
  const present = today && periodOf(today, unit, periods);
  const text = value ? write(value) : "";

  return {
    unit,
    units: options.units ?? everyUnit,
    value,
    previous: value && beside(value, -1),
    next: value && beside(value, 1),
    present: present && !isBefore(present) && !isAfter(present) ? present : null,
    isAwake: today !== null,
    isJoined: options.variant === "joined",
    size: options.size ?? "md",
    disabled: options.disabled ?? false,
    text: showPartial && value && value === present ? words.soFar(text) : text,
    ...{ widest, write, datesOf, first, last, periods, settings, words },
    hrefFor: options.hrefFor,
    renderLink: options.renderLink,
    step: (count, event) => {
      const from = latest();
      const next = from && beside(toUnit(from), count);
      if (next) change(next, count < 0 ? "previous" : "next", event);
    },
    goTo: (next, reason, event) => {
      // Somebody who goes to the present or to a month in the calendar has left the day they were on.
      if (reason === "today" || reason === "picker") setOrigin(null);
      change(next, reason, event);
    },
    changeUnit: (next, event) => {
      const from = latest();
      setUnit(next);
      if (!from) return;
      const day = dayOf(from);
      setOrigin(day);
      change(periodOf(day, next, periods), "unit", event);
    },
    inUnit: (next) => given && periodOf(dayOf(given), next, periods),
  };
}

/** A button's height for each size, which grows with a text of several lines in a narrow place. */
export const growingHeights = {
  sm: "h-auto min-h-(--glowyx-control-sm,--spacing(8))",
  md: "h-auto min-h-(--glowyx-control-md,--spacing(10))",
  lg: "h-auto min-h-(--glowyx-control-lg,--spacing(11))",
};

/** The period in words, in a place that is as wide as the longest one, so that nothing beside it moves. */
export function PeriodText({ isLive }: { isLive?: boolean }) {
  const { text, widest } = usePeriodStepper("The label");
  return (
    <span data-slot="period-stepper-place" className="grid min-w-0">
      {/* It stands in its own direction: "28 Dec 2026 – 3 Jan 2027" in a page from right to left too. */}
      <bdi
        data-slot="period-stepper-text"
        aria-live={isLive ? "polite" : undefined}
        aria-atomic={isLive}
        suppressHydrationWarning
      >
        {text || "\u00a0"}
      </bdi>
      <span
        aria-hidden="true"
        data-slot="period-stepper-widest"
        className="invisible h-0 overflow-hidden whitespace-pre"
        suppressHydrationWarning
      >
        {widest}
      </span>
    </span>
  );
}
