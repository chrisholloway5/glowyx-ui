"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { PopoverRootActions } from "@base-ui/react/popover";
import { cn } from "cn";
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { FieldGroupInput, useFieldGroup } from "../../hooks/use-field-group.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { formatDate, formatDateRange, weekdayNames } from "../../lib/date-format.js";
import {
  addDays,
  clampDate,
  daysBetween,
  matchesDate,
  monthOf,
  type PlainDate,
  startOfWeek,
} from "../../lib/date-utils.js";
import { observeSize } from "../../lib/observe-size.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import {
  type CalendarDayState,
  CalendarFrame,
  type CalendarMark,
  type CalendarTone,
  type UseCalendarMonthsOptions,
  useCalendarMonths,
} from "./calendar-parts.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";

export interface DateStripLabels extends DateLabels {
  /** The button that goes back. Default "Previous days". */
  previousDays: string;
  /** The button that goes on. Default "Next days". */
  nextDays: string;
  /** The button that brings the chosen day back into view. Default "Back to 24 Dec 2026". */
  backTo: (date: string) => string;
  /** The button that goes to the next free day. Default "Next free day: 4 January". */
  nextFree: (date: string) => string;
  /** What a form says of a day that can't be chosen any more. Default "This day isn't available. Choose another." */
  outOfRange: string;
}

const english = {
  previousDays: "Previous days",
  nextDays: "Next days",
  backTo: (date) => `Back to ${date}`,
  nextFree: (date) => `Next free day: ${date}`,
  outOfRange: "This day isn't available. Choose another.",
} satisfies Partial<DateStripLabels>;

/** The first and the last day in view. */
export interface DateStripPage {
  start: PlainDate;
  end: PlainDate;
}

export interface DateStripOwnProps
  extends Pick<
    UseCalendarMonthsOptions,
    | "min"
    | "max"
    | "isDateDisabled"
    | "getDayDescription"
    | "today"
    | "now"
    | "locale"
    | "timeZone"
    | "weekStartsOn"
    | "system"
  > {
  /** The chosen day, such as "2026-12-24", when you keep it yourself. `null` is none. */
  value?: PlainDate | null | undefined;
  /** The day chosen at the start, and after a reset of the form. Default none. */
  defaultValue?: PlainDate | null | undefined;
  /** Runs with the day that was pressed. A second press on it leaves it chosen. */
  onValueChange?: ((value: PlainDate) => void) | undefined;
  /** How many days are seen, 1 to 31, or `"auto"` for as many as fit, 3 at least. Default `7`. */
  days?: number | "auto" | undefined;
  /** How many days the buttons and a swipe go, no more than are seen. Default: all that are seen. */
  step?: number | undefined;
  /** Begins with the first day of a week. `false` begins today, or at `min` when that is later. Default `true`. */
  aligned?: boolean | undefined;
  /** Runs when other days come into view, for what you load by the page. */
  onPageChange?: ((page: DateStripPage) => void) | undefined;
  /** What is on a day. Drawn as up to three dots, and said as in "Events: 3". */
  marks?:
    | ((date: PlainDate) => CalendarMark | readonly CalendarMark[] | null | undefined)
    | undefined;
  /** What stands under the number of a day, such as a price. It has one short line. */
  renderDay?: ((date: PlainDate, state: CalendarDayState) => ReactNode) | undefined;
  /** Writes the month above the days. Default `true`. */
  showMonth?: boolean | undefined;
  /** Adds a button that opens the whole month. Default `false`. */
  withCalendar?: boolean | undefined;
  /**
   * Finds the next free day after the last one in view, or `null`. While no day in view is free, a
   * button leads there.
   */
  findNextFree?: ((after: PlainDate) => PlainDate | null | undefined) | undefined;
  /** Days that are 52, 60 or 72px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The name the day is submitted under. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Refuses an empty value when its form is sent. Default `false`. */
  required?: boolean | undefined;
  /** Nothing can be used. Default `false`. */
  disabled?: boolean | undefined;
  /** One can look through the days, and choose nothing. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks it as wrong, whatever is chosen. */
  invalid?: boolean | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?: { [Name in keyof DateStripLabels]?: DateStripLabels[Name] | undefined } | undefined;
}

export type DateStripProps = DateStripOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof DateStripOwnProps | "children" | "onChange">;

/** Where the row is. `null` until somebody moves it, so that it follows today before that. */
interface View {
  /** The first day of the page that is drawn in the middle, with a page on either side. */
  start: PlainDate;
  /** The page a button or a key leads to, while the row still moves there. */
  to?: PlainDate | undefined;
  /** The page under a finger that swipes. */
  seen?: PlainDate | undefined;
}

/** How long the row rests, in ms, before the pages beside it are drawn anew. */
const RESTS = 120;

const sizes = {
  sm: {
    row: "[--date-strip-height:var(--glowyx-date-strip-height,3.25rem)]",
    number: "text-[length:min(1rem,calc(50cqi/var(--glowyx-date-strip-days)))]",
    rem: 2.5,
  },
  md: {
    row: "[--date-strip-height:var(--glowyx-date-strip-height,3.75rem)]",
    number: "text-[length:min(1.125rem,calc(50cqi/var(--glowyx-date-strip-days)))]",
    rem: 3,
  },
  lg: {
    row: "[--date-strip-height:var(--glowyx-date-strip-height,4.5rem)]",
    number: "text-[length:min(1.375rem,calc(50cqi/var(--glowyx-date-strip-days)))]",
    rem: 3.5,
  },
};

const small = "text-[length:min(0.75rem,calc(30cqi/var(--glowyx-date-strip-days)))]";

const tileClasses = [
  "relative mx-auto flex h-(--date-strip-height) w-full max-w-16 flex-col items-center justify-center rounded-(--glowyx-date-strip-radius,--theme(--radius-lg))",
  "select-none text-foreground leading-tight tabular-nums",
  "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
].join(" ");

/** Nothing but a place to press over the whole tile, so that its name is the date and not "Thu 24". */
const dayClasses = [
  "absolute inset-0 cursor-(--glowyx-cursor-action,pointer) rounded-[inherit] border-0 bg-transparent p-0",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
].join(" ");

const chosenDay = [
  "bg-(--glowyx-date-strip-fill,--theme(--color-primary)) text-primary-foreground [print-color-adjust:exact]",
  "shadow-[0_0_14px_-2px_color-mix(in_oklab,var(--glowyx-date-strip-fill,--theme(--color-primary))_calc(var(--glow-dark,0)*75%),transparent)]",
  "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
].join(" ");
const quietDay = "hover:bg-muted hover:forced-colors:outline";
const offDay = "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100";

const dot = "size-1 rounded-full bg-(--glowyx-tone)";
const square = "size-1 bg-(--glowyx-tone)";
const diamond = "size-1 rotate-45 bg-(--glowyx-tone)";
const ring = "size-1.25 rounded-full border border-(--glowyx-tone)";
const bar = "h-1 w-2 rounded-full bg-(--glowyx-tone)";
/** A colour and a shape for each tone, the same as in the calendars. */
const markClasses: Record<CalendarTone, string> = {
  default: `${toneRing.default} ${ring}`,
  brand: `${toneRing.brand} ${dot}`,
  info: `${toneRing.info} ${dot}`,
  success: `${toneRing.success} ${bar}`,
  warning: `${toneRing.warning} ${diamond}`,
  error: `${toneRing.error} ${square}`,
  "chart-1": `[--glowyx-tone:--theme(--color-chart-1)] ${dot}`,
  "chart-2": `[--glowyx-tone:--theme(--color-chart-2)] ${square}`,
  "chart-3": `[--glowyx-tone:--theme(--color-chart-3)] ${diamond}`,
  "chart-4": `[--glowyx-tone:--theme(--color-chart-4)] ${ring}`,
  "chart-5": `[--glowyx-tone:--theme(--color-chart-5)] ${bar}`,
};

/** Three at most, and one of each kind before a second of any. */
const dotsOf = (marks: readonly CalendarMark[]) =>
  [0, 1, 2]
    .flatMap((nth) => marks.filter(({ count = 1 }) => count > nth))
    .slice(0, 3)
    .sort((a, b) => marks.indexOf(a) - marks.indexOf(b));

const whole = (value: number, low: number, high: number) =>
  Math.min(Math.max(Math.trunc(value) || low, low), high);

/** The page that a day is on, counted in steps from the page that begins with `start`. */
function pageOf(date: PlainDate, start: PlainDate, count: number, step: number): PlainDate {
  const by = daysBetween(start, date);
  const steps =
    by < 0 ? Math.floor(by / step) : by >= count ? Math.ceil((by - count + 1) / step) : 0;
  return steps === 0 ? start : addDays(start, steps * step);
}

const stopIn = (root: HTMLElement | null, slot: string) =>
  root?.querySelector<HTMLElement>(`[data-slot=${slot}][tabindex="0"]`) ?? null;

/**
 * One row of days to pick from, a page at a time. Name it with an `aria-label`, or put it in a Field.
 * Every other prop goes to the box around it.
 */
export const DateStrip = forwardRef<HTMLDivElement, DateStripProps>(function DateStrip(
  {
    value: ownValue,
    defaultValue = null,
    onValueChange,
    days = 7,
    step: ownStep,
    aligned = true,
    onPageChange,
    marks,
    renderDay,
    showMonth = true,
    withCalendar = false,
    findNextFree,
    size = "md",
    min,
    max,
    isDateDisabled,
    getDayDescription,
    today: ownToday,
    now,
    locale: ownLocale,
    timeZone,
    weekStartsOn,
    system,
    name,
    form,
    required,
    disabled: ownDisabled,
    readOnly = false,
    invalid,
    labels,
    className,
    style,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion();
  const { announce, region } = useAnnounce();

  const { locale, labels: allWords } = useDateSettings({ locale: ownLocale, labels });
  // From what stands around it too: a provider hands on words that only this piece knows.
  const words = { ...english, ...(allWords as DateLabels & Partial<DateStripLabels>) };
  const canChoose = (date: PlainDate) =>
    clampDate(date, min, max) === date && !matchesDate(date, isDateDisabled);
  const group = useFieldGroup({
    value: ownValue,
    defaultValue,
    name,
    required,
    disabled: ownDisabled,
    readOnly,
    invalid,
    form,
    message: (date: PlainDate | null) => (date && !canChoose(date) ? words.outOfRange : undefined),
    focusRef: useMemo<RefObject<HTMLElement | null>>(
      () => ({
        get current() {
          return stopIn(root.current, "date-strip-day");
        },
      }),
      [],
    ),
  });
  const { value, disabled } = group;

  const options: UseCalendarMonthsOptions = {
    ...{ min, max, isDateDisabled, getDayDescription, today: ownToday, now, timeZone },
    ...{ locale: ownLocale, weekStartsOn, system, labels, disabled, readOnly },
    selected: value,
    dayState: (date) => {
      const found = marks?.(date) ?? [];
      return { selected: date === value, marks: "tone" in found ? [found] : found };
    },
  };
  // It knows what a day is and how it is called. The months it has in view are of no use here.
  const calendar = useCalendarMonths(options);
  const { today, settings } = calendar;
  const monthIn = settings.system?.monthOf ?? monthOf;
  const write = (date: PlainDate, parts: Intl.DateTimeFormatOptions) =>
    formatDate(date, { locale, calendar: settings.system?.id, parts });

  const [fit, setFit] = useState(7);
  // Weeks stay whole where one has room.
  const auto = aligned && fit >= 7 ? fit - (fit % 7) : fit;
  const count = days === "auto" ? auto : whole(days, 1, 31);
  const step = whole(ownStep ?? count, 1, count);

  const pageWith = (date: PlainDate, start: PlainDate) => pageOf(date, start, count, step);
  const weekWith = (date: PlainDate) => pageWith(date, startOfWeek(date, settings.weekStartsOn));

  const [view, setView] = useState<View | null>(null);
  const [last, setLast] = useState(value);
  const [first] = useState(value);
  const begin = today ? clampDate(today, min, max) : (min ?? null);
  const start =
    view?.start ??
    (aligned
      ? (first ?? begin) && weekWith((first ?? begin) as PlainDate)
      : first
        ? pageWith(first, begin ?? first)
        : begin);
  const shown = view?.to ?? view?.seen ?? start;

  const lowest = min ? (aligned ? weekWith(min) : min) : null;
  const isIn = (date: PlainDate | null | undefined): date is PlainDate => {
    const by = date && shown ? daysBetween(shown, date) : -1;
    return by >= 0 && by < count;
  };
  /** Moves the row to another page: it glides when that is the next one, and is there at once when not. */
  const viewOf = (next: PlainDate): View =>
    shown && next !== shown && !isReduced && Math.abs(daysBetween(shown, next)) <= count
      ? { start: shown, to: next }
      : { start: next };

  // A value from outside brings its page along. One's own is in view already.
  if (last !== value) {
    setLast(value);
    if (value && shown && !isIn(value)) setView(viewOf(pageWith(value, shown)));
    // From now on the page is what one looked at, and not what the value would begin with.
    else if (!view && shown) setView({ start: shown });
  }

  const inPage = shown ? Array.from({ length: count }, (_, i) => addDays(shown, i)) : [];
  const end = inPage.at(-1);
  const back = shown && addDays(shown, -step);
  const previous = lowest && back && back < lowest ? lowest : back;
  const hasPrevious = Boolean(shown && !(min && shown <= min) && !(lowest && shown <= lowest));
  const next = shown && addDays(shown, step);
  const hasNext = Boolean(end && !(max && end >= max));

  const [focused, setFocused] = useState<PlainDate | null>(null);
  const canStop = (date: PlainDate | null) => isIn(date) && clampDate(date, min, max) === date;
  const stop =
    [focused, value, today].find((date) => canStop(date ?? null)) ??
    inPage.find(canChoose) ??
    inPage.find(canStop) ??
    shown;

  /** The day that gets the focus as soon as it is drawn. */
  const waiting = useRef<PlainDate | null>(null);
  const dayIn = (date: PlainDate) =>
    scroller.current?.querySelector<HTMLElement>(`[data-date="${date}"]`) ?? null;
  const focusWaiting = () => {
    const day = waiting.current && dayIn(waiting.current);
    if (!day) return;
    waiting.current = null;
    // The row moves by itself. A browser that scrolls as well would stop it on its way.
    day.focus({ preventScroll: true });
  };
  useIsomorphicLayoutEffect(focusWaiting);

  const speaks = useRef(false);
  const turnTo = (page: PlainDate, focus?: PlainDate) => {
    if (focus) {
      setFocused(focus);
      waiting.current = focus;
      focusWaiting();
    }
    if (page !== shown) setView(viewOf(page));
  };
  const press = (page: PlainDate | null) => {
    if (!page) return;
    speaks.current = true;
    turnTo(page);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, date: PlainDate) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !shown || !end) return;
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const byDays = (days: number) => () => [addDays(date, days), shown] as const;
    const targets: Record<string, () => readonly [PlainDate, PlainDate]> = {
      ArrowLeft: byDays(isRtl ? 1 : -1),
      ArrowRight: byDays(isRtl ? -1 : 1),
      Home: () => [shown, shown],
      End: () => [end, shown],
      PageUp: () => [addDays(date, -step), hasPrevious && previous ? previous : shown],
      PageDown: () => [addDays(date, step), hasNext && next ? next : shown],
    };
    const target = targets[event.key]?.();
    if (!target) return;
    event.preventDefault();
    const day = clampDate(target[0], min, max);
    const page = pageWith(day, target[1]);
    turnTo(lowest && page < lowest && day >= lowest ? lowest : page, day);
  };

  const choose = (date: PlainDate) => {
    if (!canChoose(date) || readOnly || disabled || date === value) return;
    group.setValue(date);
    onValueChange?.(date);
  };

  /** How far a day stands from the place of the first one in view, in px, and how wide a day is. */
  const measure = (date: PlainDate) => {
    const box = scroller.current;
    const cell = dayIn(date)?.closest("[data-slot=date-strip-cell]");
    if (!box || !cell) return null;
    const style = getComputedStyle(box);
    const [outer, inner] = [box.getBoundingClientRect(), cell.getBoundingClientRect()];
    const isRtl = style.direction === "rtl";
    const by = isRtl
      ? inner.right - outer.right + (Number.parseFloat(style.paddingRight) || 0)
      : inner.left - outer.left - (Number.parseFloat(style.paddingLeft) || 0);
    return { by, days: inner.width ? Math.round(by / inner.width) * (isRtl ? -1 : 1) : null };
  };
  const place = (date: PlainDate, behavior: "instant" | "smooth") => {
    const box = scroller.current;
    const by = measure(date)?.by;
    if (!box || !by || Math.abs(by) < 0.5) return;
    if (typeof box.scrollBy === "function") box.scrollBy({ left: by, behavior });
    else (box as HTMLElement).scrollLeft += by;
  };
  /** The page that is under one's eyes now, or `null` where nothing has a size. */
  const measured = () => {
    const days = start ? measure(start)?.days : null;
    return start && days !== null && days !== undefined ? addDays(start, -days) : null;
  };

  const isTouched = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The row has come to rest: its page moves to the middle, and new ones are drawn beside it. */
  const settle = useStableCallback(() => {
    if (isTouched.current || !view || !shown || (!view.to && !view.seen)) return;
    const box = scroller.current;
    const active = box?.ownerDocument.activeElement;
    // The day with the focus may have been swiped away, and is gone in a moment.
    if (stop && active && active !== dayIn(stop) && box?.contains(active)) waiting.current = stop;
    setView({ start: shown });
  });
  const rest = useStableCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(settle, RESTS);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const follow = () => {
    rest();
    if (view?.to) return;
    const seen = measured();
    if (!start || !seen || seen === shown) return;
    speaks.current = true;
    setView({ start, seen });
  };
  /** A hand takes the row while it still glides. */
  const interrupt = () => {
    if (start && view?.to) setView({ start, seen: measured() ?? view.to });
  };

  // New days before the page would push it along, so it is put back before anything is painted.
  const isNearLowest = lowest && start && lowest <= start && daysBetween(lowest, start) <= count;
  const from = isNearLowest ? lowest : start && addDays(start, -count);
  useIsomorphicLayoutEffect(() => {
    if (start) place(start, "instant");
  }, [start, from, count]);
  const to = view?.to;
  useIsomorphicLayoutEffect(() => {
    if (!to) return;
    place(to, "smooth");
    rest();
  }, [to]);

  const onSize = useStableCallback((width: number) => {
    if (days === "auto") {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setFit(whole(width / (sizes[size].rem * rem), 3, 31));
    }
    if (start && !view?.to && !view?.seen) place(start, "instant");
  });
  useEffect(() => {
    const box = scroller.current;
    return box ? observeSize(box, ({ width }) => onSize(width), { box: "content-box" }) : undefined;
  }, [onSize]);

  // Not while the row is under a finger: what one only passes needn't be loaded.
  const settled = view?.to ?? start;
  const told = useRef<string | null>(null);
  const tell = useStableCallback((start: PlainDate, count: number) => {
    const page = { start, end: addDays(start, count - 1) };
    const text = `${page.start}/${page.end}`;
    const isFirst = told.current === null;
    if (told.current === text) return;
    told.current = text;
    if (isFirst) return;
    if (speaks.current) {
      announce(formatDateRange(page, { locale, calendar: settings.system?.id, dateStyle: "long" }));
    }
    speaks.current = false;
    onPageChange?.(page);
  });
  useEffect(() => {
    if (settled) tell(settled, count);
  }, [settled, count, tell]);

  const monthTextOf = (start: PlainDate, end: PlainDate) => {
    const yearOf = (date: PlainDate) => monthIn(date).slice(0, monthIn(date).lastIndexOf("-"));
    if (yearOf(start) !== yearOf(end)) {
      const short = { month: "short", year: "numeric" } as const;
      return words.range(write(start, short), write(end, short));
    }
    // The month that most of the days are in.
    const months = inPage.map(monthIn);
    const counted = (month: string) => months.filter((one) => one === month).length;
    const most = months.reduce((a, b) => (counted(b) > counted(a) ? b : a));
    return calendar.monthLabel(most);
  };
  const monthText = shown && end ? monthTextOf(shown, end) : "";

  const weekdays = useMemo(() => {
    const short = weekdayNames(locale, "short", 0);
    return short.some((name) => name.length > 4) ? weekdayNames(locale, "narrow", 0) : short;
  }, [locale]);
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  const drawn: PlainDate[] = [];
  if (start && from) {
    const lastPage =
      max && max > start ? pageWith(max, start) : max ? start : addDays(start, count);
    const until = Math.min(daysBetween(from, lastPage), daysBetween(from, start) + count) + count;
    for (let i = 0; i < until; i++) drawn.push(addDays(from, i));
  }

  const isAllOff = inPage.length > 0 && !disabled && !inPage.some(canChoose);
  const free = isAllOff && end ? findNextFree?.(end) : null;
  const isAway = Boolean(value && shown && !isIn(value));

  return (
    <div
      ref={useMergedRefs(root, ref)}
      data-slot="date-strip"
      data-size={size}
      {...mergeProps<"div">(group.rootProps, props as ComponentPropsWithoutRef<"div">)}
      aria-describedby={
        [group.rootProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined
      }
      style={{ "--glowyx-date-strip-days": count, ...style } as CSSProperties}
      className={cn(
        "relative flex w-full min-w-0 flex-col gap-1 text-foreground",
        // Days that stand far apart don't read as a row any more.
        days === "auto" ? "max-w-full" : "max-w-[calc(var(--glowyx-date-strip-days)*4.5rem)]",
        sizes[size].row,
        renderDay && "[&_[data-slot=date-strip-tile]]:h-[calc(var(--date-strip-height)+1rem)]",
        "data-invalid:rounded-md data-invalid:outline data-invalid:outline-destructive data-invalid:outline-offset-4 forced-colors:data-invalid:outline-2 forced-colors:data-invalid:outline-dashed",
        className,
      )}
    >
      <div data-slot="date-strip-header" className="flex min-h-10 items-center gap-1 ps-2.5">
        <div
          data-slot="date-strip-month"
          className="wrap-break-word min-w-0 flex-1 text-balance font-medium text-sm leading-5"
          suppressHydrationWarning
        >
          {showMonth && monthText}
        </div>
        {isAway && value && shown && (
          <Button
            variant="ghost"
            size="sm"
            data-slot="date-strip-back"
            aria-label={words.backTo(
              formatDate(value, { locale, calendar: settings.system?.id, dateStyle: "medium" }),
            )}
            className="px-2.5 text-primary"
            // The button goes with the press, so the focus goes to the day.
            onClick={() => turnTo(pageWith(value, shown), value)}
          >
            {write(value, { day: "numeric", month: "short" })}
          </Button>
        )}
        <div data-slot="date-strip-steps" className="flex shrink-0">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.previousDays}
            disabled={disabled || !hasPrevious}
            focusableWhenDisabled={!disabled}
            onClick={() => hasPrevious && press(previous)}
          >
            <ChevronLeftIcon
              data-slot="date-strip-step-icon"
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.nextDays}
            disabled={disabled || !hasNext}
            focusableWhenDisabled={!disabled}
            onClick={() => hasNext && press(next)}
          >
            <ChevronRightIcon
              data-slot="date-strip-step-icon"
              aria-hidden="true"
              className="rtl:rotate-180"
            />
          </Button>
          {withCalendar && (
            <StripCalendar
              options={{ ...options, defaultMonth: shown && !value ? monthIn(shown) : undefined }}
              label={words.chooseDate}
              onChoose={choose}
            />
          )}
        </div>
      </div>
      <div data-slot="date-strip-frame" className="@container w-full">
        <div
          ref={scroller}
          data-slot="date-strip-scroller"
          // Firefox would make a tab stop of it, beside the one day that is.
          tabIndex={-1}
          onScroll={follow}
          onWheel={interrupt}
          onTouchStart={() => {
            isTouched.current = true;
            interrupt();
          }}
          onTouchEnd={() => {
            isTouched.current = false;
            rest();
          }}
          onTouchCancel={() => {
            isTouched.current = false;
            rest();
          }}
          className={cn(
            "snap-x snap-mandatory scroll-px-2.5 overflow-y-hidden overscroll-x-contain px-2.5 py-2 outline-none",
            // A box that scrolls would need something in it that takes the focus.
            disabled ? "overflow-x-hidden" : "overflow-x-auto",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            // Room for the ring of the first and the last day, and none for half a word of their neighbours.
            "[mask-image:linear-gradient(to_right,transparent_0.375rem,#000_0.4375rem,#000_calc(100%-0.4375rem),transparent_calc(100%-0.375rem))]",
          )}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: one row of days that scrolls is no table */}
          <div
            role="grid"
            data-slot="date-strip-grid"
            aria-label={monthText || undefined}
            aria-busy={shown ? undefined : true}
            aria-readonly={readOnly || undefined}
            aria-disabled={disabled || undefined}
            suppressHydrationWarning
          >
            {/* biome-ignore lint/a11y/useSemanticElements: see above */}
            {/* biome-ignore lint/a11y/useFocusableInteractive: the button in a cell has the focus */}
            <div
              role="row"
              data-slot="date-strip-row"
              className={cn(
                "flex after:w-2.5 after:flex-none after:content-['']",
                renderDay
                  ? "min-h-[calc(var(--date-strip-height)+1rem)]"
                  : "min-h-(--date-strip-height)",
              )}
            >
              {drawn.map((date, index) => {
                const month = monthIn(date);
                const state = calendar.getDayState(date, month);
                const { selected, unavailable, marks: found = [] } = state;
                const button = calendar.getDayProps(date, month);
                const dots = dotsOf(found);
                const snaps = index === 0 || daysBetween(start as PlainDate, date) % step === 0;
                return (
                  // biome-ignore lint/a11y/useSemanticElements: see above
                  // biome-ignore lint/a11y/useFocusableInteractive: see above
                  <div
                    key={date}
                    role="gridcell"
                    data-slot="date-strip-cell"
                    data-selected={selected ? "" : undefined}
                    data-today={state.today ? "" : undefined}
                    data-unavailable={unavailable ? "" : undefined}
                    aria-selected={selected || undefined}
                    className={cn(
                      "w-[calc(100%/var(--glowyx-date-strip-days))] flex-none px-0.5",
                      // Nobody can bring it into view, and half of it would stand at the edge.
                      disabled && !inPage.includes(date) && "invisible",
                      snaps && "snap-start",
                    )}
                  >
                    <div
                      data-slot="date-strip-tile"
                      className={cn(
                        tileClasses,
                        selected ? chosenDay : !unavailable && !disabled && quietDay,
                        (unavailable || disabled) && offDay,
                      )}
                    >
                      <span aria-hidden="true" data-slot="date-strip-text" className="contents">
                        <span
                          data-slot="date-strip-weekday"
                          className={cn(small, !selected && "text-muted-foreground")}
                          suppressHydrationWarning
                        >
                          {weekdays[new Date(`${date}T00:00Z`).getUTCDay()]}
                        </span>
                        <span
                          data-slot="date-strip-number"
                          className={cn(
                            "font-medium",
                            sizes[size].number,
                            unavailable && !state.beyond && "line-through",
                            state.today && "font-bold",
                            state.today && !selected && "text-primary",
                          )}
                          suppressHydrationWarning
                        >
                          {numbers.format(state.day)}
                        </span>
                        {renderDay && (
                          <span
                            data-slot="date-strip-content"
                            className={cn(
                              // It may reach into the gap between two days.
                              "flex h-4 max-w-[calc(100%+0.25rem)] flex-none items-center justify-center overflow-hidden whitespace-nowrap tracking-tight",
                              "text-[length:min(0.75rem,calc(26cqi/var(--glowyx-date-strip-days)))]",
                              !selected && "text-muted-foreground",
                            )}
                          >
                            {renderDay(date, state)}
                          </span>
                        )}
                        <span
                          data-slot="date-strip-marks"
                          className="flex h-1.5 items-center justify-center gap-0.5"
                        >
                          {(dots.length > 0
                            ? dots
                            : state.today
                              ? [{ tone: "brand" as const }]
                              : []
                          ).map(({ tone }, index) => (
                            <span
                              // biome-ignore lint/suspicious/noArrayIndexKey: dots of one tone are alike
                              key={index}
                              data-slot="date-strip-mark"
                              className={cn(
                                "shrink-0 [print-color-adjust:exact]",
                                markClasses[tone],
                                // On the fill of the chosen day a colour of its own could vanish.
                                selected && "[--glowyx-tone:currentColor]",
                                "forced-colors:forced-color-adjust-none forced-colors:[--glowyx-tone:currentColor]",
                              )}
                            />
                          ))}
                        </span>
                      </span>
                      <button
                        type="button"
                        data-slot="date-strip-day"
                        data-date={date}
                        disabled={disabled}
                        tabIndex={date === stop ? 0 : -1}
                        aria-label={button["aria-label"]}
                        aria-current={button["aria-current"]}
                        // The keys walk over it, so that one learns why it is off.
                        aria-disabled={unavailable || undefined}
                        onFocus={() => {
                          setFocused(date);
                          // Or a row that nobody has moved would go on at midnight.
                          if (!view && shown) setView({ start: shown });
                        }}
                        onKeyDown={(event) => onKeyDown(event, date)}
                        onClick={(event) => {
                          // Safari gives a pressed button no focus.
                          event.currentTarget.focus({ preventScroll: true });
                          choose(date);
                        }}
                        className={dayClasses}
                        suppressHydrationWarning
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {findNextFree && (
        // Its place is kept, so that nothing below moves from page to page.
        <div data-slot="date-strip-free" className="flex min-h-8 justify-center">
          {free && shown && (
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-8 max-w-full whitespace-normal py-1"
              onClick={() => turnTo(pageWith(free, shown), free)}
            >
              {words.nextFree(write(free, { day: "numeric", month: "long" }))}
            </Button>
          )}
        </div>
      )}
      {region}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
});

interface StripCalendarProps {
  options: UseCalendarMonthsOptions;
  label: string;
  onChoose: (date: PlainDate) => void;
}

/** The button with the whole month behind it. */
function StripCalendar({ options, label, onChoose }: StripCalendarProps) {
  const actions = useRef<PopoverRootActions | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Popover actionsRef={actions as RefObject<PopoverRootActions | null>}>
      <PopoverTrigger
        disabled={options.disabled}
        render={
          <Button variant="ghost" size="icon-sm" aria-label={label}>
            <CalendarDaysIcon aria-hidden="true" />
          </Button>
        }
      />
      <PopoverContent
        ref={popup}
        align="end"
        aria-label={label}
        initialFocus={() => stopIn(popup.current, "calendar-day")}
        className="w-fit p-3"
      >
        <StripMonth
          options={options}
          label={label}
          onChoose={(date) => {
            onChoose(date);
            actions.current?.close();
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function StripMonth({ options, label, onChoose }: StripCalendarProps) {
  const calendar = useCalendarMonths({ ...options, onDayPress: onChoose });
  return <CalendarFrame aria-label={label} calendar={calendar} caption="menus" />;
}
