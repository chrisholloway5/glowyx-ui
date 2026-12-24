"use client";

import {
  createContext,
  createElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { type HourCycle, hourCycleOf } from "../lib/date-format.js";
import {
  type PlainDate,
  type PlainMonth,
  type Weekday,
  weekendOf,
  weekStartOf,
} from "../lib/date-utils.js";
import { type InstantLike, localTimeZone, type TimeZoneId } from "../lib/time-zone.js";
import { useFormatLocale } from "./use-format-locale.js";
import { useHydrated } from "./use-hydrated.js";

/** The words of the date pieces that Intl doesn't know. A date in them is written already. */
export interface DateLabels {
  /** Default "Today". */
  today: string;
  /** Default "Previous month". */
  previousMonth: string;
  /** Default "Next month". */
  nextMonth: string;
  /** Default "Previous year". */
  previousYear: string;
  /** Default "Next year". */
  nextYear: string;
  /** Default "Choose a month". */
  chooseMonth: string;
  /** Default "Choose a year". */
  chooseYear: string;
  /** The name of the button that opens an empty calendar. Default "Choose a date". */
  chooseDate: string;
  /** The same button with a date chosen. Default "Change date, 24 December 2026". */
  changeDate: (date: string) => string;
  /** Default "Start date". */
  startDate: string;
  /** Default "End date". */
  endDate: string;
  /** What stands between two fields. Default "to". */
  to: string;
  /** A range as a sentence. Default "24 December 2026 to 28 December 2026". */
  range: (start: string, end: string) => string;
  /** Default "Week 52". */
  week: (week: number) => string;
  /** Said behind a chosen day. Default "selected". */
  selected: string;
  /** Said behind a day that can't be chosen. Default "unavailable". */
  unavailable: string;
  /** A part of a date that isn't filled in. Default "Empty". */
  empty: string;
  /** Default "Clear". */
  clear: string;
  /** Default "Apply". */
  apply: string;
  /** Default "Cancel". */
  cancel: string;
}

/** Months of another kind than the Gregorian ones. Values stay "2026-12-24" whatever is shown. */
export interface DateCalendarSystem {
  /** The calendar's name in Intl, such as "persian". */
  id: string;
  /** The month a day is in. */
  monthOf: (date: PlainDate) => PlainMonth;
  /** The days of a month, in order. */
  daysOfMonth: (month: PlainMonth) => PlainDate[];
  /** The same day so many months later. */
  addMonths: (date: PlainDate, months: number) => PlainDate;
  /** The same day so many years later. */
  addYears: (date: PlainDate, years: number) => PlainDate;
}

export interface DateSettings {
  /**
   * The language dates are written in. Without it the server and the first paint write American
   * English, and the reader's own follows. A page from a server should pass the language it is in.
   */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * What today is, and how moments are shown. Plain dates such as "2026-12-24" don't change with it.
   * Default: the reader's own, and "UTC" until the page is hydrated.
   */
  timeZone?: TimeZoneId | undefined;
  /** The first day of a week, 0 (Sunday) to 6. Default: the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** The days off. Default: the locale's. */
  weekend?: readonly Weekday[] | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The time on the server, for what depends on today in its HTML: see useNow. */
  now?: InstantLike | undefined;
  /** Another kind of calendar. Default: the Gregorian one. */
  system?: DateCalendarSystem | undefined;
  /** Your own words. Those you leave out stay as they are around it, and English at last. */
  labels?: { [Name in keyof DateLabels]?: DateLabels[Name] | undefined } | undefined;
}

export interface DateSettingsProviderProps extends DateSettings {
  children?: ReactNode | undefined;
}

export interface UseDateSettingsReturn {
  /** What to hand to Intl. Undefined is the reader's own language. */
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  weekStartsOn: Weekday;
  weekend: readonly Weekday[];
  hourCycle: HourCycle;
  now: InstantLike | undefined;
  /** Undefined for the Gregorian calendar. */
  system: DateCalendarSystem | undefined;
  /** Every word, each in English when nobody gave another. */
  labels: DateLabels;
}

const english: DateLabels = {
  today: "Today",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  chooseMonth: "Choose a month",
  chooseYear: "Choose a year",
  chooseDate: "Choose a date",
  changeDate: (date) => `Change date, ${date}`,
  startDate: "Start date",
  endDate: "End date",
  to: "to",
  range: (start, end) => `${start} to ${end}`,
  week: (week) => `Week ${week}`,
  selected: "selected",
  unavailable: "unavailable",
  empty: "Empty",
  clear: "Clear",
  apply: "Apply",
  cancel: "Cancel",
};

const DateSettingsContext = createContext<DateSettings>({});

const isPlain = (value: unknown): value is Record<string, unknown> =>
  Array.isArray(value) ||
  (typeof value === "object" &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype);

/** Whether two values say the same: objects written anew in each render do. */
function isSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof Intl.Locale && b instanceof Intl.Locale) return String(a) === String(b);
  if (!isPlain(a) || !isPlain(b)) return false;
  const keys = Object.keys(a);
  // `key in b`: with an undefined value in one of them, equal numbers of keys can be other keys.
  return (
    keys.length === Object.keys(b).length && keys.every((key) => key in b && isSame(a[key], b[key]))
  );
}

/** The object of an earlier render while it says the same, so that what depends on it rests. */
function useSame<Value>(value: Value): Value {
  const last = useRef(value);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const same = isSame(last.current, value) ? last.current : value;
  useEffect(() => {
    last.current = same;
  }, [same]);
  return same;
}

/** `inner` over `outer`, where undefined says nothing, for a single label too. */
function merge<Settings extends object>(outer: Settings, inner: Settings): Settings {
  const said = Object.entries(inner).filter(([, value]) => value !== undefined);
  return { ...outer, ...Object.fromEntries(said) };
}

function mergeSettings(outer: DateSettings, inner: DateSettings): DateSettings {
  const labels = merge(outer.labels ?? {}, inner.labels ?? {});
  return { ...merge(outer, inner), labels };
}

/**
 * Sets the language, the time zone, the first day of the week, the clock and the words for every date
 * piece inside. One inside another changes only what it names. It draws no element.
 */
export function DateSettingsProvider({ children, ...own }: DateSettingsProviderProps) {
  const outer = useContext(DateSettingsContext);
  const inner = useSame(own);
  const settings = useMemo(() => mergeSettings(outer, inner), [outer, inner]);
  return createElement(DateSettingsContext.Provider, { value: settings }, children);
}

/**
 * The settings that hold here: a component's `own` props first, then the nearest
 * DateSettingsProvider, then what the locale says. The answer is the same object until one of them
 * changes, but for a label that is a function written in the render.
 */
export function useDateSettings(own: DateSettings = {}): UseDateSettingsReturn {
  const outer = useContext(DateSettingsContext);
  const inner = useSame(own);
  const settings = useMemo(() => mergeSettings(outer, inner), [outer, inner]);
  const locale = useFormatLocale(settings.locale);
  const hydrated = useHydrated();
  return useMemo(
    () => ({
      locale,
      timeZone: settings.timeZone ?? (hydrated ? localTimeZone() : "UTC"),
      weekStartsOn: settings.weekStartsOn ?? weekStartOf(locale),
      weekend: settings.weekend ?? weekendOf(locale),
      hourCycle: settings.hourCycle ?? hourCycleOf(locale),
      now: settings.now,
      system: settings.system,
      // mergeSettings has left out the undefined ones.
      labels: { ...english, ...(settings.labels as Partial<DateLabels>) },
    }),
    [settings, locale, hydrated],
  );
}
