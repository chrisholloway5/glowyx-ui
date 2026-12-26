"use client";

import { cn } from "cn";
import {
  CalendarClockIcon,
  CalendarIcon,
  CheckIcon,
  CircleAlertIcon,
  type LucideIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useCallback,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow, useToday } from "../../hooks/use-now.js";
import {
  type DateParts,
  formatDate,
  formatTimeOfDay,
  type HourCycle,
} from "../../lib/date-format.js";
import { daysBetween, isPlainDate, type PlainDate } from "../../lib/date-utils.js";
import { formatDuration } from "../../lib/duration-format.js";
import { formatRelativeTime } from "../../lib/relative-format.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "../../lib/time-zone.js";
import { type Tone, toneRing, toneSurfaces } from "../../lib/tone-styles.js";
import { Badge } from "./badge.js";

export type DueState = "upcoming" | "soon" | "today" | "overdue" | "done";

export interface DueDateDetails {
  /** `null` until it is known what day it is, as in a server's HTML without `now`. */
  state: DueState | null;
  /** The days until then by the calendar, below 0 when it is over. `null` as the state is. */
  days: number | null;
  /** What it would write: "3 days overdue". */
  text: string;
}

export interface DueDateLabels {
  /** Up to six days ahead. Default "Due tomorrow", "Due in 3 days". */
  due: (when: string) => string;
  /** Further away. Default "Due 24 Dec". */
  dueOn: (date: string) => string;
  /** A day and the time of a moment. Default "today at 17:00". */
  at: (day: string, time: string) => string;
  /** Default "3 days overdue". */
  overdue: (length: string) => string;
  /** A moment that is over since today, or for less than twelve hours. Default "Overdue since 17:00". */
  overdueSince: (time: string) => string;
  /** After more than 30 days. Default "24 Nov, overdue". */
  overdueOn: (date: string) => string;
  /** Default "Done". */
  done: string;
  /** Default "Done 23 Dec". */
  doneOn: (date: string) => string;
  /** Default "Done 2 days late". */
  doneLate: (length: string) => string;
  /** The words and the date with `format="both"`. Default "Due tomorrow · 24 Dec". */
  both: (words: string, date: string) => string;
}

const english: DueDateLabels = {
  due: (when) => `Due ${when}`,
  dueOn: (date) => `Due ${date}`,
  at: (day, time) => `${day} at ${time}`,
  overdue: (length) => `${length} overdue`,
  overdueSince: (time) => `Overdue since ${time}`,
  overdueOn: (date) => `${date}, overdue`,
  done: "Done",
  doneOn: (date) => `Done ${date}`,
  doneLate: (length) => `Done ${length} late`,
  both: (words, date) => `${words} · ${date}`,
};

export interface DueDateOwnProps {
  /**
   * A day such as `"2026-12-24"`, which is due until its end, or a moment (an ISO text with its zone,
   * milliseconds or a Date) for a deadline with a time.
   */
  value: InstantLike | PlainDate | null | undefined;
  /** When it was done, as a day or a moment. `true` when nobody knows when. */
  completedAt?: InstantLike | PlainDate | boolean | null | undefined;
  /** From how many days before on it counts as near, or `{ hours: 24 }` for a moment. Default `3`. */
  soon?: number | { hours: number } | undefined;
  /**
   * Words up to six days ahead and 30 days after, and the date beyond them. The date alone. Or both.
   * Default `"relative"`.
   */
  format?: "relative" | "date" | "both" | undefined;
  /** Words alone, words behind an icon, or a badge. Default `"text"`. */
  variant?: "text" | "icon" | "badge" | undefined;
  /** 12 or 14px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What stands there without a `value`, such as "No due date". Default nothing. */
  placeholder?: ReactNode | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where the day ends. Default: that of DateSettingsProvider, else where the visitor is. */
  timeZone?: TimeZoneId | undefined;
  /** 12 for AM and PM, or 24. Default: the language's. */
  hourCycle?: HourCycle | undefined;
  /**
   * The time on the server. With it the server's HTML has the words already. Without it that has the
   * date, and the words follow when the page is hydrated.
   */
  now?: InstantLike | undefined;
  /** Your own words. */
  labels?: Partial<DueDateLabels> | undefined;
  /** Draws your own content from the state, the days and the text. */
  children?: ((due: DueDateDetails) => ReactNode) | undefined;
}

export type DueDateProps = DueDateOwnProps &
  Omit<ComponentPropsWithoutRef<"time">, keyof DueDateOwnProps | "dateTime">;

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
  console.warn(`Glowyx UI: ${message}`);
}

type Point = PlainDate | number;

/** A day, or a moment in milliseconds. `null` for nothing, and for what is neither. */
function read(value: unknown): Point | null {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  if (isPlainDate(value)) return value;
  try {
    const at = epochOf(value as InstantLike);
    // Throws outside the years 1 to 9999.
    toWallTime(at, "UTC");
    return at;
  } catch (error) {
    warn(`DueDate can't read a date: ${(error as Error).message}.`);
    return null;
  }
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** For so long after a moment its time says more than "1 day": five minutes after midnight that would be wrong. */
const LATELY = 12 * HOUR;
/** From so many days away on, and after so many too late, the date says more than their number. */
const [AHEAD, BEHIND] = [7, 30];

const looks: Record<DueState, { tone: Tone; words: string; icon: LucideIcon }> = {
  upcoming: { tone: "default", words: "text-muted-foreground", icon: CalendarIcon },
  soon: { tone: "warning", words: "text-foreground", icon: CalendarClockIcon },
  today: { tone: "warning", words: "font-medium text-foreground", icon: CalendarClockIcon },
  overdue: { tone: "error", words: "text-destructive", icon: CircleAlertIcon },
  // However late it was: nobody can change that any more.
  done: { tone: "default", words: "text-muted-foreground", icon: CheckIcon },
};

const sizes = {
  sm: { text: "text-xs/4 [&_svg]:size-3.5", badge: "[&_svg]:size-3" },
  md: { text: "text-sm/5 [&_svg]:size-4", badge: "px-2.5 text-[0.8125rem]/4.5 [&_svg]:size-3.5" },
};

/**
 * A deadline that says how close it is: due tomorrow, 3 days overdue, done. A day is due until it
 * ends. It keeps itself up to date.
 */
export const DueDate = forwardRef<HTMLTimeElement, DueDateProps>(function DueDate(
  { value, placeholder, ...props },
  ref,
) {
  const due = read(value);
  if (due !== null) return <Due ref={ref} {...props} due={due} />;
  if (placeholder === undefined || placeholder === null) return null;
  const { size = "md", className } = props;
  return (
    <span
      data-slot="due-date-placeholder"
      className={cn("text-muted-foreground", sizes[size].text, className)}
    >
      {placeholder}
    </span>
  );
});

interface Saying {
  state: DueState | null;
  text: string;
  isDated?: boolean | undefined;
  isTimed?: boolean | undefined;
}

const Due = forwardRef<HTMLTimeElement, Omit<DueDateProps, "value"> & { due: Point }>(function Due(
  {
    due,
    completedAt,
    soon = 3,
    format = "relative",
    variant = "text",
    size = "md",
    locale: ownLocale,
    timeZone: ownZone,
    hourCycle: ownCycle,
    now: ownNow,
    labels,
    className,
    children,
    ...props
  },
  ref,
) {
  const settings = useDateSettings({
    ...{ locale: ownLocale, timeZone: ownZone, hourCycle: ownCycle, now: ownNow },
  });
  const { locale, timeZone, now } = settings;
  const words = { ...english, ...labels };

  const isMoment = typeof due === "number";
  const over = isMoment ? due + MINUTE : Number.NaN;
  const near = isMoment && typeof soon === "object" ? due - soon.hours * HOUR : Number.NaN;
  const nearDays = typeof soon === "object" ? soon.hours / 24 : soon;
  const every = useCallback(
    (time: number) => {
      const next = [near, over, over - MINUTE + LATELY].filter((at) => at > time);
      return Math.min(...next, Number.POSITIVE_INFINITY) - time;
    },
    [near, over],
  );
  const today = useToday({ timeZone, now });
  const time = useNow({ every, now });

  const wall = isMoment ? toWallTime(due, timeZone) : due;
  const day = wall.slice(0, 10);
  const days = today && time !== null ? daysBetween(today, day) : null;

  // Beside a date Intl writes "9:05", also where the language writes "09:05" everywhere else.
  const hour = /^\P{Nd}*\p{Nd}{2}/u.test(formatTimeOfDay("09:00", settings))
    ? "2-digit"
    : "numeric";
  const write = (wall: string) => {
    const parts: DateParts = {
      ...{ day: "numeric", month: "short" },
      ...(today?.slice(0, 4) !== wall.slice(0, 4) && { year: "numeric" }),
      ...(wall.includes("T") && { hour, minute: "2-digit" }),
    };
    return formatDate(wall, {
      ...{ locale, parts, hourCycle: settings.hourCycle, calendar: settings.system?.id },
    });
  };
  const lengthOf = (count: number, unit: "day" | "hour" | "minute") =>
    formatDuration(count, { unit, units: [unit], locale });

  /** What it says, and whether the date or the time is in it already. */
  const say = (): Saying => {
    if (completedAt !== undefined && completedAt !== null && completedAt !== false) {
      const done = read(completedAt);
      const doneDay = typeof done === "number" ? toWallTime(done, timeZone).slice(0, 10) : done;
      const late = doneDay ? daysBetween(day, doneDay) : 0;
      const minutes = isMoment && typeof done === "number" ? Math.floor((done - due) / MINUTE) : 0;
      let text = words.done;
      if (minutes > 0 && minutes < 60) text = words.doneLate(lengthOf(minutes, "minute"));
      else if (minutes > 0 && (late <= 0 || minutes < LATELY / MINUTE))
        text = words.doneLate(lengthOf(Math.floor(minutes / 60), "hour"));
      else if (late > 0) text = words.doneLate(lengthOf(late, "day"));
      // With both dates in it nobody could tell which is which.
      else if (doneDay && format !== "both") text = words.doneOn(write(doneDay));
      return { state: "done", text };
    }
    if (days === null || time === null) return { state: null, text: write(wall), isDated: true };

    if (isMoment ? time >= over || (time > due && days < 0) : days < 0) {
      if (days === 0 || (isMoment && time - due < LATELY)) {
        const text = words.overdueSince(formatTimeOfDay(wall, settings));
        return { state: "overdue", text, isTimed: true };
      }
      const text = words.overdue(lengthOf(-days, "day"));
      return -days > BEHIND && format !== "date"
        ? { state: "overdue", text: words.overdueOn(write(day)), isDated: true }
        : { state: "overdue", text };
    }
    let state: DueState = "upcoming";
    if (days <= 0) state = "today";
    else if (Number.isNaN(near) ? days <= nearDays : time >= near) state = "soon";
    if (days >= AHEAD) return { state, text: words.dueOn(write(day)), isDated: true };
    const when = formatRelativeTime(day, { now: `${today}T12:00Z`, timeZone: "UTC", locale });
    if (!isMoment || days > 1) return { state, text: words.due(when) };
    const text = words.due(words.at(when, formatTimeOfDay(wall, settings)));
    return { state, text, isTimed: true };
  };
  const { state, text, isDated, isTimed } = say();

  const isDate = format === "date";
  let shown = isDate ? write(wall) : text;
  if (format === "both" && !isDated) shown = words.both(text, write(isTimed ? day : wall));
  const look = looks[state ?? "upcoming"];
  const isQuiet = !state || state === "upcoming";
  const Icon = look.icon;
  const isBadge = variant === "badge";
  const root = {
    // On its own from the text around: in a right-to-left line it would be "days overdue 3".
    dir: "auto",
    ...props,
    ref: ref as ForwardedRef<HTMLTimeElement>,
    "data-slot": "due-date",
    "data-state": state ?? undefined,
    "data-variant": variant,
    children: children ? (
      children({ state, days, text })
    ) : (
      <>
        {/* A date alone says its state with the colour, so that an icon has to say it too. */}
        {(variant !== "text" || (isDate && !isQuiet)) && (
          <span
            aria-hidden="true"
            data-slot="due-date-icon"
            className={cn(
              "flex h-[1lh] shrink-0 items-center",
              look.tone !== "default" && "text-(--glowyx-tone)",
            )}
          >
            <Icon />
          </span>
        )}
        <span data-slot="due-date-text" className="min-w-0" suppressHydrationWarning>
          {shown}
        </span>
        {isDate && !isQuiet && (
          <span data-slot="due-date-state" className="sr-only" suppressHydrationWarning>
            , {text}
          </span>
        )}
      </>
    ),
  };
  const machine = isMoment ? new Date(due).toISOString() : due;
  const classes = cn(
    // In a row a title gives way first.
    "relative max-w-full shrink-0 tabular-nums",
    toneRing[look.tone],
    !isBadge && ["inline-flex items-start gap-1.5", sizes[size].text, look.words],
  );
  if (!isBadge) return <time dateTime={machine} {...root} className={cn(classes, className)} />;
  return (
    <Badge
      {...root}
      variant="outline"
      render={<time dateTime={machine} />}
      className={cn(
        classes,
        "items-start whitespace-normal",
        toneSurfaces.soft[look.tone],
        look.tone === "default" && "text-muted-foreground",
        sizes[size].badge,
        className,
      )}
    />
  );
});
