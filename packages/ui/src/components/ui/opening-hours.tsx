"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type DateLabels, useDateSettings } from "../../hooks/use-date-settings.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  groupEqualDays,
  type HoursOverride,
  type HoursSpan,
  openingState,
  type WeeklyHours,
} from "../../lib/availability-utils.js";
import {
  formatDate,
  formatDateRange,
  formatTimeOfDay,
  type HourCycle,
  weekdayNames,
} from "../../lib/date-format.js";
import { directionOf } from "../../lib/date-segments.js";
import { addDays, daysBetween, type PlainDate, type Weekday } from "../../lib/date-utils.js";
import {
  epochOf,
  type InstantLike,
  localTimeZone,
  timeZoneOffset,
  toWallTime,
} from "../../lib/time-zone.js";
import { Status, type StatusOwnProps, type StatusProps } from "./status.js";

/** How it is at a moment. */
export type OpeningHoursState = "open" | "closing-soon" | "closed";

export interface OpeningHoursLabels extends Pick<DateLabels, "range" | "to"> {
  /** The name of the table. Default "Opening hours". */
  hours: string;
  /** `day` is there when it isn't today or tonight. Default "Open, closes at 18:00". */
  open: (time: string, day?: string) => string;
  /** Default "Closes soon, at 18:00". */
  closesSoon: (time: string) => string;
  /** Default "Closed, opens tomorrow at 9:00". `day` isn't there when it is today. */
  opens: (time: string, day?: string) => string;
  /** Closed, without a day in the next two weeks on which it opens. Default "Closed". */
  closed: string;
  /** Open now, and at every hour of the next two weeks. Default "Open 24 hours a day". */
  alwaysOpen: string;
  /** Behind the sentence, for somebody whose clocks show another time. Default "local time". */
  localTime: string;
  /** A day without hours. Default "Closed". */
  closedDay: string;
  /** A day from midnight to midnight. Default "Open 24 hours". */
  allDay: string;
  /** All seven days, when they are alike. Default "Every day". */
  everyDay: string;
}

const onDay = (day?: string) => (day ? ` ${day}` : "");

const english: Omit<OpeningHoursLabels, "range" | "to"> = {
  hours: "Opening hours",
  open: (time, day) => `Open, closes${onDay(day)} at ${time}`,
  closesSoon: (time) => `Closes soon, at ${time}`,
  opens: (time, day) => `Closed, opens${onDay(day)} at ${time}`,
  closed: "Closed",
  alwaysOpen: "Open 24 hours a day",
  localTime: "local time",
  closedDay: "Closed",
  allDay: "Open 24 hours",
  everyDay: "Every day",
};

interface Shared {
  hours: WeeklyHours;
  /** `null` on a server that wasn't given the time, and until the page is hydrated. */
  time: number | null;
  soon: number;
  size: "sm" | "md";
  locale: Intl.LocalesArgument;
  hourCycle: HourCycle;
  weekStartsOn: Weekday;
  words: OpeningHoursLabels;
}

const OpeningHoursContext = createContext<Shared | null>(null);

function useOpeningHours(part: string): Shared {
  const shared = useContext(OpeningHoursContext);
  if (!shared) throw new Error(`${part} belongs inside an <OpeningHours>.`);
  return shared;
}

export interface OpeningHoursOwnProps {
  /** The zone of the place, its hours by weekday, and other hours for single dates. */
  hours: WeeklyHours;
  /** From how many minutes before the end it says so. Default 30. */
  soon?: number | undefined;
  /** The size of the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of the days and the times. Default: the DateSettingsProvider's, else the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The first day in the table, 0 (Sunday) to 6. Default: the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** The time on the server, so that its HTML says already whether it is open. The reader's clock goes on from there. */
  now?: InstantLike | undefined;
  /** Shows how it is at this moment, and stays there. */
  at?: InstantLike | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof OpeningHoursLabels]?: OpeningHoursLabels[Name] | undefined }
    | undefined;
  /** Default: the status, and the table below it. */
  children?: ReactNode | undefined;
}

export type OpeningHoursProps = OpeningHoursOwnProps &
  Omit<PartProps<"div">, keyof OpeningHoursOwnProps>;

/** Whether a place is open, when that changes, and its hours. The clocks of the place count, not the reader's. */
export const OpeningHours = forwardRef<HTMLDivElement, OpeningHoursProps>(function OpeningHours(
  { hours, soon = 30, size = "md", locale, hourCycle, weekStartsOn, now, at, labels, ...props },
  ref,
) {
  const settings = useDateSettings({
    locale,
    hourCycle,
    weekStartsOn,
    now,
    labels: { range: labels?.range, to: labels?.to },
  });
  const running = useNow({ now: at ?? settings.now, paused: at !== undefined });
  const given = Object.fromEntries(
    Object.entries(labels ?? {}).filter(([, word]) => word !== undefined),
  );
  const shared: Shared = {
    hours,
    time: at === undefined ? running : epochOf(at),
    soon,
    size,
    locale: settings.locale,
    hourCycle: settings.hourCycle,
    weekStartsOn: settings.weekStartsOn,
    words: { ...english, ...settings.labels, ...given },
  };
  return (
    <OpeningHoursContext.Provider value={shared}>
      {usePart(
        "div",
        "opening-hours",
        "relative flex w-full max-w-(--glowyx-opening-hours-width,--theme(--container-xs)) flex-col items-start gap-3",
        {
          ...props,
          children: props.children ?? (
            <>
              <OpeningHoursStatus />
              <OpeningHoursTable />
            </>
          ),
        },
        ref as ForwardedRef<HTMLElement>,
        { "data-size": size },
      )}
    </OpeningHoursContext.Provider>
  );
});

const tones: Record<OpeningHoursState, NonNullable<StatusOwnProps["tone"]>> = {
  open: "success",
  "closing-soon": "warning",
  closed: "default",
};

export interface OpeningHoursStatusOwnProps {
  /** As Status's. Default `"dot"`. */
  variant?: StatusOwnProps["variant"] | undefined;
  /** Has a screen reader say so when it opens or closes while the page is open. Default `true`. */
  announce?: boolean | undefined;
}

export type OpeningHoursStatusProps = OpeningHoursStatusOwnProps &
  Omit<
    StatusProps,
    keyof OpeningHoursStatusOwnProps | "tone" | "live" | "pulse" | "icon" | "children"
  >;

/** "Open, closes at 18:00". Its own part, so that it can stand alone, such as in a header. */
export const OpeningHoursStatus = forwardRef<HTMLSpanElement, OpeningHoursStatusProps>(
  function OpeningHoursStatus({ announce: speaks = true, className, ...props }, ref) {
    const { hours, time, soon, size, locale, hourCycle, words } =
      useOpeningHours("OpeningHoursStatus");
    const { announce, region } = useAnnounce();
    const isHydrated = useHydrated();
    const { timeZone } = hours;

    let state: OpeningHoursState | null = null;
    let sentence = "";
    if (time !== null) {
      const { open, closesSoon, changesAt } = openingState(hours, time, { soon });
      state = closesSoon ? "closing-soon" : open ? "open" : "closed";
      if (changesAt === null) sentence = open ? words.alwaysOpen : words.closed;
      else {
        const [day = "", clock = ""] = toWallTime(changesAt, timeZone).split("T");
        const away = daysBetween(toWallTime(time, timeZone).slice(0, 10), day);
        const at = formatTimeOfDay(clock, { locale, hourCycle });
        // A night that ends at two is still today for whoever is out in it.
        const isTonight =
          open && currentDay(hours, epochOf(changesAt) - 60_000) === currentDay(hours, time);
        const on =
          away === 0 || isTonight
            ? undefined
            : away === 1
              ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(1, "day")
              : formatDate(day, {
                  locale,
                  parts:
                    away < 7
                      ? { weekday: "long" }
                      : { weekday: "long", day: "numeric", month: "long" },
                });
        sentence = closesSoon ? words.closesSoon(at) : (open ? words.open : words.opens)(at, on);
        // Which hour is meant, the reader can't know from a clock that shows another.
        if (isHydrated && timeZoneOffset(time, timeZone) !== timeZoneOffset(time, localTimeZone()))
          sentence += ` (${words.localTime})`;
      }
    }

    const last = useRef(state);
    useEffect(() => {
      if (speaks && last.current && state && last.current !== state) announce(sentence);
      last.current = state;
    }, [state, sentence, speaks, announce]);

    return (
      <>
        <Status
          ref={ref}
          size={size}
          {...props}
          tone={tones[state ?? "closed"]}
          data-state={state ?? undefined}
          className={cn(
            // Its place is kept until the time is known, and nobody reads what isn't sure.
            state === null && "invisible",
            // A ring that stands still. A moving one would draw the eye for as long as it is open.
            state === "open" &&
              "[&_[data-slot=status-dot]]:ring-(length:--glowyx-ring-width,3px) [&_[data-slot=status-dot]]:ring-(--glowyx-tone)/25",
            className,
          )}
          suppressHydrationWarning
        >
          {sentence || "\u00a0"}
        </Status>
        {speaks && region}
      </>
    );
  },
);

const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;
const hoursKey = ({ spans, label }: HoursOverride) =>
  `${label ?? ""} ${spans.map(({ start, end }) => `${start} ${end}`).join()}`;

/** The day whose hours count now: that of yesterday until its night is over. */
function currentDay({ week, overrides = [], timeZone }: WeeklyHours, time: number): PlainDate {
  const [today = "", clock = ""] = toWallTime(time, timeZone).split("T");
  const before = addDays(today, -1);
  const spans =
    overrides.filter(({ date }) => date === before).at(-1)?.spans ?? week[weekdayOf(before)] ?? [];
  const isNight = spans.some(({ start, end }) => end < start && clock < end);
  return isNight ? before : today;
}

/** Other hours in the next seven days. Days in a row with the same ones are one. */
function comingOverrides({ overrides = [] }: WeeklyHours, from: PlainDate) {
  const byDate = new Map(overrides.map((override) => [override.date, override]));
  const rows: { start: PlainDate; end: PlainDate; override: HoursOverride }[] = [];
  for (let i = 0; i <= 7; i++) {
    const date = addDays(from, i);
    const override = byDate.get(date);
    const last = rows.at(-1);
    if (!override) continue;
    if (last && addDays(last.end, 1) === date && hoursKey(last.override) === hoursKey(override))
      last.end = date;
    else rows.push({ start: date, end: date, override });
  }
  return rows;
}

export interface OpeningHoursTableOwnProps {
  /** Writes days in a row with the same hours as one: "Monday to Friday". Default `true`. */
  groupDays?: boolean | undefined;
}

export type OpeningHoursTableProps = OpeningHoursTableOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, "children">;

/** The hours of the week, and below them those of single dates in the next seven days. */
export const OpeningHoursTable = forwardRef<HTMLTableElement, OpeningHoursTableProps>(
  function OpeningHoursTable({ groupDays = true, className, ...props }, ref) {
    const { hours, time, size, locale, hourCycle, weekStartsOn, words } =
      useOpeningHours("OpeningHoursTable");
    const names = weekdayNames(locale, "long", 0);
    const today = time === null ? null : currentDay(hours, time);
    const others = today === null ? [] : comingOverrides(hours, today);
    const isOther = others.some(({ start }) => start === today);

    const groups = groupEqualDays(hours.week, weekStartsOn).flatMap(({ days, spans }) =>
      groupDays ? [{ days, spans }] : days.map((day) => ({ days: [day], spans })),
    );
    const nameOf = (days: readonly Weekday[]) => {
      const [first = "", ...rest] = days.map((day) => names[day] ?? "");
      if (rest.length === 6) return words.everyDay;
      if (rest.length < 2)
        return new Intl.ListFormat(locale, { type: "conjunction" }).format([first, ...rest]);
      return words.range(first, rest.at(-1) ?? "");
    };

    const at = (clock: string) => formatTimeOfDay(clock, { locale, hourCycle });
    const dir = directionOf(locale);
    const row = (
      key: string,
      name: ReactNode,
      spans: readonly HoursSpan[],
      isCurrent: boolean,
      label?: string,
    ) => (
      <tr
        key={key}
        data-slot="opening-hours-row"
        data-current={isCurrent ? "" : undefined}
        className={cn(
          "align-baseline text-muted-foreground",
          isCurrent && "font-medium text-foreground",
        )}
      >
        <th
          scope="row"
          // On the cell that is read, as screen readers pass over what is said of a row.
          aria-current={isCurrent ? "date" : undefined}
          data-slot="opening-hours-day"
          className="py-1 pe-6 text-start [font-weight:inherit] first-letter:uppercase"
          suppressHydrationWarning
        >
          {name}
          {label && (
            <span
              data-slot="opening-hours-label"
              className="block font-normal text-muted-foreground text-xs/4"
            >
              {label}
            </span>
          )}
        </th>
        {/* relative: what only a screen reader reads stands in the cell, and not at the end of the page. */}
        <td data-slot="opening-hours-times" className="relative py-1 text-end tabular-nums">
          {spans.length === 0
            ? words.closedDay
            : spans.map(({ start, end }) => (
                <span
                  key={start}
                  data-slot="opening-hours-span"
                  className="block whitespace-nowrap"
                >
                  {/* On a page that runs the other way, 09:00 to 18:00 would read 18:00 to 09:00. */}
                  <bdi dir={dir} suppressHydrationWarning>
                    {start === "00:00" && end === "00:00" ? (
                      words.allDay
                    ) : (
                      <>
                        {at(start)} <span aria-hidden="true">–</span>
                        <span data-slot="opening-hours-to" className="sr-only">
                          {words.to}
                        </span>{" "}
                        {at(end)}
                      </>
                    )}
                  </bdi>
                </span>
              ))}
        </td>
      </tr>
    );

    return (
      <table
        aria-label={words.hours}
        {...props}
        ref={ref}
        data-slot="opening-hours-table"
        className={cn(
          "w-full border-collapse",
          size === "sm" ? "text-xs/4" : "text-sm/5",
          className,
        )}
      >
        <tbody data-slot="opening-hours-week">
          {groups.map(({ days, spans }) =>
            row(
              String(days[0]),
              nameOf(days),
              spans,
              today !== null && !isOther && days.includes(weekdayOf(today)),
            ),
          )}
        </tbody>
        {others.length > 0 && (
          <tbody
            data-slot="opening-hours-dates"
            className="border-border border-t before:block before:h-1 [&>tr:first-child>:where(td,th)]:pt-2"
          >
            {others.map(({ start, end, override }) =>
              row(
                start,
                start === end
                  ? formatDate(start, {
                      locale,
                      parts: { weekday: "short", day: "numeric", month: "short" },
                    })
                  : formatDateRange(
                      { start, end },
                      { locale, parts: { weekday: "short", day: "numeric", month: "short" } },
                    ),
                override.spans,
                today !== null && today >= start && today <= end,
                override.label,
              ),
            )}
          </tbody>
        )}
      </table>
    );
  },
);
