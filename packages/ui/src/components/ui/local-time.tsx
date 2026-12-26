"use client";

import { cn } from "cn";
import { MoonIcon, SunIcon } from "lucide-react";
import { type ForwardedRef, Fragment, forwardRef, type ReactNode, useId } from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type DateParts,
  type FormatDateOptions,
  formatDate,
  formatDateRange,
  formatTimeOfDay,
  type HourCycle,
} from "../../lib/date-format.js";
import {
  daysBetween,
  isPlainDate,
  type PlainDate,
  type PlainDateTime,
  type PlainTime,
  parseTime,
} from "../../lib/date-utils.js";
import {
  epochOf,
  type InstantLike,
  isSameTimeZone,
  type TimeZoneId,
  timeZoneLabel,
  toWallTime,
} from "../../lib/time-zone.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** A moment, or a day, a time or both as a clock shows them, which are the same in every zone. */
export type LocalTimeValue = InstantLike | PlainDate | PlainTime | PlainDateTime;

/** A zone with the name of its place, where that isn't the city in its id. */
export interface LocalTimeZone {
  timeZone: TimeZoneId;
  label: string;
}

export interface LocalTimeLabels {
  /** The reader's own row in a list. Default "Your time". */
  local: string;
  /** How far the day of a row is from the first one's. Default "next day", "previous day". */
  dayOffset: (days: number) => string;
  /** The city of a zone, to translate it: it gets the id and the English name. */
  city: (timeZone: TimeZoneId, city: string) => string;
}

export interface LocalTimeOwnProps {
  /**
   * A moment (an ISO text with its zone, milliseconds or a Date). A day, a time or a date-time without
   * a zone is written as it is and never moved.
   */
  value?: LocalTimeValue | null | undefined;
  /** The beginning of a span, in place of `value`. */
  start?: LocalTimeValue | null | undefined;
  /** The end of a span. Without it the span is open. */
  end?: LocalTimeValue | null | undefined;
  /** How the date is written, or `"none"` for the time alone. Default `"medium"`, and `"none"` with `live`. */
  dateStyle?: FormatDateOptions["dateStyle"] | "none" | undefined;
  /** `"medium"` has the seconds, `"none"` leaves the time out. Default `"short"`. */
  timeStyle?: FormatDateOptions["timeStyle"] | "none" | undefined;
  /** The parts one by one, in place of the two styles: `{ weekday: "short", hour: "numeric" }`. */
  parts?: DateParts | undefined;
  /** Writes the time in this zone. Default: the reader's, or that of a DateSettingsProvider. */
  timeZone?: TimeZoneId | undefined;
  /** Names the zone: when it isn't the reader's, always or never. Default `"auto"`. */
  showZone?: "auto" | "always" | "never" | undefined;
  /** The same moment in other zones too: ids, or `{ timeZone, label }`. */
  zones?: readonly (TimeZoneId | LocalTimeZone)[] | undefined;
  /** Where those stand: behind the time on hover and focus, or as a list with it. Default `"tooltip"`. */
  zonesIn?: "tooltip" | "list" | undefined;
  /** Shows the present time, and goes on. Default `false`. */
  live?: boolean | undefined;
  /** `"sm"` is smaller than the text around, `"md"` like it and `"lg"` larger, for a clock. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The zone a server writes in, which doesn't know the reader's. Default `"UTC"`. */
  serverZone?: TimeZoneId | undefined;
  /** What stands there without a value. Default `"Not set"`. */
  fallback?: ReactNode | undefined;
  /** Default: that of DateSettingsProvider, else the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The time on the server, for `live`. Without it a clock is empty until the page is hydrated. */
  now?: InstantLike | undefined;
  /** Your own words. Those you leave out are English. */
  labels?: { [Name in keyof LocalTimeLabels]?: LocalTimeLabels[Name] | undefined } | undefined;
}

export type LocalTimeProps = LocalTimeOwnProps &
  Omit<PartProps<"time">, "children" | "dateTime" | keyof LocalTimeOwnProps>;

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

const english: LocalTimeLabels = {
  local: "Your time",
  dayOffset: (days) =>
    days === 1
      ? "next day"
      : days === -1
        ? "previous day"
        : `${Math.abs(days)} days ${days > 0 ? "later" : "earlier"}`,
  city: (_, city) => city,
};

const DAY = 86_400_000;

/** Milliseconds for a moment, or the text of what has no zone. `null` for nothing, and for what is neither. */
function read(value: LocalTimeValue | null | undefined): number | string | null {
  if (value === null || value === undefined) return null;
  try {
    if (typeof value === "string") {
      if (parseTime(value)) return value;
      const [day, time, rest] = value.split("T");
      if (isPlainDate(day) && rest === undefined && (time === undefined || parseTime(time))) {
        return value;
      }
    }
    const ms = epochOf(value);
    // Throws outside the years 1 to 9999, as with nanoseconds. No zone is a day away from UTC, so what
    // stands a day inside can be written in all of them. The zero dates of databases can't.
    toWallTime(ms - DAY, "UTC");
    toWallTime(ms + DAY, "UTC");
    return ms;
  } catch (error) {
    warn(`LocalTime shows its fallback: ${(error as Error).message}.`);
    return null;
  }
}

/** What a value says: a moment, a time of day, or a day with or without a time. */
const kindOf = (time: number | string | null) =>
  typeof time === "number" ? "moment" : time?.indexOf(":") === 2 ? "time" : "day";

function isZone(zone: TimeZoneId): boolean {
  try {
    toWallTime(0, zone);
    return true;
  } catch (error) {
    warn(`LocalTime leaves a zone out: ${(error as Error).message}.`);
    return false;
  }
}

/** "New York" for "America/New_York". */
const cityOf = (zone: TimeZoneId) => (zone.split("/").at(-1) ?? zone).replaceAll("_", " ");

const sizeClasses = {
  sm: "text-[0.8125em]",
  md: "",
  lg: "font-semibold text-[1.75em] leading-tight tracking-tight",
};
/** In a list the rows have their own room as well. */
const rowClasses = {
  sm: "gap-2 py-1.5 text-xs",
  md: "gap-2.5 py-2 text-sm",
  lg: "gap-3 py-3 text-base",
};

/** The time alone in parts, as a span needs it, written like that of `timeStyle`: "04:00", in Spanish "4:00". */
function timeParts(seconds: boolean, { locale, hourCycle }: Styles): DateParts {
  const [hour] = formatTimeOfDay("04:00", { locale, hourCycle }).match(/\p{Nd}+/u) ?? [];
  return {
    hour: hour?.length === 2 ? "2-digit" : "numeric",
    minute: "2-digit",
    ...(seconds && { second: "2-digit" }),
  };
}

type Styles = Pick<LocalTimeOwnProps, "dateStyle" | "timeStyle" | "parts" | "hourCycle" | "locale">;

/** One or two wall-clock times as a text. A span says once what both ends share. */
function write(times: readonly (string | null)[], isSpan: boolean, styles: Styles): string {
  const { timeStyle, parts, hourCycle, locale } = styles;
  const [first = null, last = null] = times;
  const seconds = timeStyle === "medium";
  const isTime = kindOf(first ?? last) === "time";
  // Without its date a day alone would say nothing.
  const isDay = !times.some((time) => time?.includes(":"));
  const dateStyle = isDay && styles.dateStyle === "none" ? "medium" : styles.dateStyle;
  // Over midnight. Intl would put the earlier time first, and close a bar before it opens.
  if (isTime && first && last && last < first) {
    const [from, to] = [first, last].map((time) =>
      formatTimeOfDay(time, { locale, hourCycle, seconds }),
    ) as [string, string];
    return `${from}${/\s/.test(from) ? " – " : "–"}${to}`;
  }
  if ((isTime || (dateStyle === "none" && !parts)) && !isSpan) {
    return formatTimeOfDay(first ?? "", { locale, hourCycle, seconds });
  }
  const options: FormatDateOptions = {
    locale,
    hourCycle,
    parts: parts ?? (dateStyle === "none" || isTime ? timeParts(seconds, styles) : undefined),
    dateStyle: dateStyle === "none" ? undefined : dateStyle,
    timeStyle: timeStyle === "none" ? undefined : timeStyle,
  };
  // A time alone has no day, and Intl needs one.
  const whole = (time: string | null) => (time && isTime ? `1970-01-01T${time}` : time);
  return isSpan
    ? formatDateRange({ start: whole(first), end: whole(last) }, options)
    : formatDate(first ?? "", options);
}

/**
 * A moment as date and time where the reader is, in a `<time>`. With `zonesIn="list"` it is a `<ul>`
 * with a row for each zone.
 */
export const LocalTime = forwardRef<HTMLElement, LocalTimeProps>(function LocalTime(
  { value, start, end, live = false, now, fallback = "Not set", timeStyle, ...props },
  ref,
) {
  const isSpan = !live && (start !== undefined || end !== undefined);
  if (live) {
    return <Clock ref={ref} {...props} timeStyle={timeStyle} now={now} />;
  }
  const times = (isSpan ? [start, end] : [value]).map(read);
  const [first = null, last = null] = times;
  const isMixed = first !== null && last !== null && kindOf(first) !== kindOf(last);
  if (isMixed) warn("LocalTime shows its fallback: start and end are of two kinds.");
  if (isMixed || times.every((time) => time === null)) {
    return <Fallback ref={ref} {...props} fallback={fallback} />;
  }
  return <Time ref={ref} {...props} timeStyle={timeStyle} times={times} isSpan={isSpan} />;
});

type InnerProps = Omit<LocalTimeProps, "value" | "start" | "end" | "live" | "now" | "fallback">;

const Fallback = forwardRef<HTMLElement, InnerProps & { fallback: ReactNode }>(function Fallback(
  { fallback, size = "md", ...rest },
  ref,
) {
  // eslint-disable-next-line -- they are only kept out of the rest
  const { dateStyle, timeStyle, parts, timeZone, showZone, zones, zonesIn, ...others } = rest;
  // eslint-disable-next-line -- they are only kept out of the rest
  const { serverZone, locale, hourCycle, labels, render: _, ...props } = others;
  return (
    <span
      {...props}
      ref={ref}
      data-slot="local-time-fallback"
      className={cn("text-muted-foreground", sizeClasses[size], props.className)}
    >
      {fallback}
    </span>
  );
});

/** The present time. By itself, so that only a clock renders with each tick. */
const Clock = forwardRef<HTMLElement, InnerProps & { now: InstantLike | undefined }>(function Clock(
  { now, ...props },
  ref,
) {
  const settings = useDateSettings({ now });
  const time = useNow({
    every: props.timeStyle === "medium" || props.parts?.second ? "second" : "minute",
    now: settings.now,
  });
  return (
    // Until the page knows the time, any time holds its place.
    <Time ref={ref} dateStyle="none" {...props} times={[time ?? 0]} live unknown={time === null} />
  );
});

interface TimeProps extends InnerProps {
  times: readonly (number | string | null)[];
  isSpan?: boolean | undefined;
  live?: boolean | undefined;
  /** The time is only there for its size. */
  unknown?: boolean | undefined;
}

const Time = forwardRef<HTMLElement, TimeProps>(function Time(
  {
    times,
    isSpan = false,
    live = false,
    unknown = false,
    dateStyle = "medium",
    timeStyle = "short",
    parts,
    timeZone: ownZone,
    showZone = "auto",
    zones = [],
    zonesIn = "tooltip",
    size = "md",
    serverZone = "UTC",
    locale: ownLocale,
    hourCycle: ownCycle,
    labels,
    ...props
  },
  ref,
) {
  const hydrated = useHydrated();
  const settings = useDateSettings({ locale: ownLocale, hourCycle: ownCycle });
  const { locale, hourCycle } = settings;
  const words = { ...english, ...definedOf(labels) };
  const id = useId();

  // Without a zone from the page, a server's answer to "where is the reader" is UTC, which nobody is.
  const isGuess = !hydrated && settings.timeZone === "UTC";
  const reader = isGuess ? serverZone : settings.timeZone;
  const zone = ownZone && isZone(ownZone) ? ownZone : reader;
  const isReaders = !isGuess && isSameTimeZone(zone, reader);
  const isMoment = times.some((time) => typeof time === "number");
  const styles = { dateStyle, timeStyle, parts, hourCycle, locale };
  const at = (one: TimeZoneId) =>
    times.map((time) =>
      typeof time === "number" ? toWallTime(time, one, { seconds: true }) : time,
    );
  const machine = times.find((time) => time !== null) ?? 0;
  const dateTime = unknown
    ? undefined
    : typeof machine === "number"
      ? new Date(machine).toISOString()
      : machine;
  const nameOf = (one: TimeZoneId) => words.city(one, cityOf(one));

  const main = write(at(zone), isSpan, styles);
  const named = isMoment && (showZone === "always" || (showZone === "auto" && !isReaders));
  const others = isMoment
    ? zones
        .map((one) => (typeof one === "string" ? { timeZone: one, label: nameOf(one) } : one))
        .filter(({ timeZone }) => isZone(timeZone))
    : [];
  const isList = zonesIn === "list" && others.length > 0;
  const hasTooltip = !isList && others.length > 0 && !unknown;

  const dayAt = (one: TimeZoneId) => (at(one).find(Boolean) ?? "").slice(0, 10);
  const rowsFrom = (first: TimeZoneId, list: readonly LocalTimeZone[]) =>
    list.map((row) => {
      const days = daysBetween(dayAt(first), dayAt(row.timeZone));
      const isDay = timeStyle === "none";
      const short = write(at(row.timeZone), isSpan, {
        ...styles,
        // The day stands in the first row, and in the others as far as it is another.
        ...(!isDay && !parts && { dateStyle: "none" }),
      });
      const full = write(at(row.timeZone), isSpan, {
        ...styles,
        dateStyle: "full",
        parts: undefined,
      });
      const hour = Number(at(row.timeZone).find(Boolean)?.slice(11, 13));
      return { ...row, days, short, full, isLight: hour >= 6 && hour < 18 };
    });

  const isInList = others.some(({ timeZone }) => isSameTimeZone(timeZone, zone));
  const own = { timeZone: zone, label: isReaders ? words.local : nameOf(zone) };
  const listed = isList && !isInList ? [own, ...others] : others;
  const rows =
    isList || hasTooltip ? rowsFrom(isList ? (listed[0] ?? own).timeZone : zone, listed) : [];

  const list = isList
    ? rows.map(({ timeZone, label, days, short, full, isLight }, index) => {
        const Icon = isLight ? SunIcon : MoonIcon;
        return (
          <li
            // Two places can share a zone.
            // biome-ignore lint/suspicious/noArrayIndexKey: a row keeps nothing of its own
            key={index}
            data-slot="local-time-row"
            className={cn(
              "relative flex flex-wrap items-center border-border not-first:border-t forced-colors:border-[CanvasText]",
              rowClasses[size],
            )}
          >
            <Icon
              aria-hidden="true"
              data-slot="local-time-icon"
              className={cn("size-[1.15em] shrink-0 text-muted-foreground", unknown && "invisible")}
            />
            <span data-slot="local-time-city" className="wrap-anywhere min-w-0 font-medium">
              {label}
            </span>
            <time
              dateTime={dateTime}
              data-slot="local-time-value"
              className={cn("ms-auto text-end tabular-nums", unknown && "invisible")}
            >
              <span aria-hidden="true" data-slot="local-time-seen">
                {days !== 0 && (
                  <span
                    data-slot="local-time-day"
                    className="me-2 text-[0.85em] text-muted-foreground"
                  >
                    {words.dayOffset(days)}
                  </span>
                )}
                <bdi data-slot="local-time-clock" suppressHydrationWarning>
                  {index === 0 && !live ? write(at(timeZone), isSpan, styles) : short}
                </bdi>
              </span>
              {/* Not selected, or both would be copied. */}
              <span
                data-slot="local-time-label"
                className="sr-only select-none"
                suppressHydrationWarning
              >
                {`, ${full}`}
              </span>
            </time>
          </li>
        );
      })
    : null;

  const text = (
    <>
      <span
        id={hasTooltip ? id : undefined}
        data-slot="local-time-value"
        className={cn(unknown && "invisible")}
        // Engines of another age put other words and marks between the parts: "at", or a comma.
        suppressHydrationWarning
      >
        {main}
      </span>
      {named && (
        <>
          {" "}
          <span
            data-slot="local-time-zone"
            className="font-normal text-[0.85em] text-muted-foreground tracking-normal"
            // Engines of another age write "GMT" and "GMT+0" for one zone.
            suppressHydrationWarning
          >
            {live ? nameOf(zone) : timeZoneLabel(Number(machine), zone, locale, "short")}
          </span>
        </>
      )}
    </>
  );

  const element = usePart(
    // One hook for both: a list isn't text, so it can't stand in a time.
    (isList ? "ul" : "time") as "time",
    "local-time",
    isList
      ? "m-0 w-full min-w-0 list-none p-0"
      : cn(
          "tabular-nums",
          sizeClasses[size],
          hasTooltip && [
            // Firefox takes the padding off the line before the margin gives it back, so in a box that is as wide
            // as its words the last one went onto a second line. A percentage is nothing while a box looks for
            // its width: there the box takes the padding in, and everywhere else the end is as the start.
            "[--glowyx-local-time-end:--spacing(-0.5)] supports-[-moz-appearance:none]:[--glowyx-local-time-end:max(--spacing(-0.5),-100%)]",
            "-ms-0.5 me-(--glowyx-local-time-end) cursor-default rounded-sm px-0.5 underline decoration-muted-foreground decoration-dotted underline-offset-4",
            "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          ],
        ),
    { ...props, children: list ?? text },
    ref as ForwardedRef<HTMLElement>,
    isList
      ? {}
      : {
          dateTime,
          dir: "auto",
          // What takes the focus needs a name, and a time has none from its text. The tooltip is for
          // the eyes: a screen reader gets the same from the description.
          ...(hasTooltip && {
            tabIndex: 0,
            "aria-labelledby": props["aria-label"] ? undefined : id,
            suppressHydrationWarning: true,
            "aria-description": rows.map(({ label, full }) => `${label}, ${full}`).join("; "),
          }),
        },
  );
  if (!hasTooltip) return element;
  return (
    <Tooltip>
      <TooltipTrigger data-slot="local-time" render={element} />
      <TooltipContent variant="surface" size="md">
        <span
          data-slot="local-time-zones"
          className="grid grid-cols-[auto_auto] items-baseline gap-x-6 gap-y-1"
        >
          {rows.map(({ label, days, short }, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two places can share a zone
            <Fragment key={index}>
              <span data-slot="local-time-city">{label}</span>
              <span data-slot="local-time-clock" className="text-end tabular-nums">
                {days !== 0 && (
                  <span data-slot="local-time-day" className="me-2 text-muted-foreground text-xs">
                    {words.dayOffset(days)}
                  </span>
                )}
                <bdi data-slot="local-time-value">{short}</bdi>
              </span>
            </Fragment>
          ))}
        </span>
      </TooltipContent>
    </Tooltip>
  );
});

/** Without the names that say nothing, which would take the place of the English ones. */
function definedOf(labels: LocalTimeOwnProps["labels"]): Partial<LocalTimeLabels> {
  return Object.fromEntries(
    Object.entries(labels ?? {}).filter(([, value]) => value !== undefined),
  );
}
