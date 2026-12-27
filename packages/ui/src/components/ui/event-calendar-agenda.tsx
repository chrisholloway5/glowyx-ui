"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type AgendaDay, type AgendaRow, agendaDays, agendaWeeks } from "../../lib/agenda-rows.js";
import { formatDate, formatDateRange, formatTimeOfDay } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  daysBetween,
  minutesToTime,
  monthOf,
  type PlainDate,
  startOfWeek,
  type Weekday,
  weekOf,
} from "../../lib/date-utils.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { eventStartText } from "../../lib/event-time-text.js";
import { dayLabel } from "../../lib/relative-format.js";
import { toWallTime } from "../../lib/time-zone.js";
import { toneRing } from "../../lib/tone-styles.js";
import {
  EventCalendar,
  type EventCalendarLabels,
  type EventCalendarOwnProps,
  type EventCalendarRenderDetails,
  type EventCalendarSpan,
  type EventCalendarTone,
  type UseEventCalendarReturn,
  useEventCalendar,
} from "./event-calendar.js";
import { LoadMore } from "./load-more.js";
import { Skeleton } from "./skeleton.js";

/** The words that the agenda writes. The first five come from the EventCalendar around it, if there is one. */
export interface EventCalendarAgendaLabels
  extends Pick<EventCalendarLabels, "allDay" | "event" | "loading" | "range" | "week"> {
  /** Beside an event of several days. Default "day 2 of 4". */
  dayOf: (day: number, days: number) => string;
  /** On the first day of the list, for an event that began before. Default "since 21 December". */
  since: (date: string) => string;
  /** On its last day, or in the morning after. Default "until 12:00". */
  until: (time: string) => string;
  /** On a day without events. Default "Nothing planned". */
  nothing: string;
  /** Said behind the name of an event that is over. Default "over". */
  over: string;
  /** Said behind the name of one that goes on. Default "now". */
  now: string;
  /** On the button at the end. Default "Show later events". */
  later: string;
  /** On the button at the start. Default "Show earlier events". */
  earlier: string;
  /** Above the button at the end. Default "Up to 19 January 2027". */
  upTo: (date: string) => string;
  /** Below the button at the start. Default "From 21 December 2026". */
  from: (date: string) => string;
  /** Said once more are there, or none. Default "12 more events". */
  added: (count: number) => string;
  /** When more didn't come. Default "That didn't load." */
  error: string;
  /** On the button after that. Default "Try again". */
  retry: string;
}

type OwnLabels = Omit<EventCalendarAgendaLabels, keyof EventCalendarLabels>;

const english: OwnLabels = {
  dayOf: (day, days) => `day ${day} of ${days}`,
  since: (date) => `since ${date}`,
  until: (time) => `until ${time}`,
  nothing: "Nothing planned",
  over: "over",
  now: "now",
  later: "Show later events",
  earlier: "Show earlier events",
  upTo: (date) => `Up to ${date}`,
  from: (date) => `From ${date}`,
  added: (count) =>
    count === 0 ? "No more events" : count === 1 ? "1 more event" : `${count} more events`,
  error: "That didn't load.",
  retry: "Try again",
};

/** What an agenda alone needs to be told, and otherwise knows from the EventCalendar around it. */
type AloneProps<Data> = Pick<
  EventCalendarOwnProps<Data>,
  | "calendars"
  | "onEventPress"
  | "loading"
  | "size"
  | "locale"
  | "timeZone"
  | "weekStartsOn"
  | "hourCycle"
  | "now"
>;

type Load = (options: { signal: AbortSignal }) => unknown;

export interface EventCalendarAgendaOwnProps<Data = unknown> extends AloneProps<Data> {
  /**
   * The events of an agenda that stands alone. Inside an EventCalendar leave them out, and all that
   * is said of the calendar too: it takes them from there.
   */
  events?: readonly CalendarEvent<Data>[] | undefined;
  /** The first day of an agenda alone. Default: today, also when midnight comes. */
  from?: PlainDate | undefined;
  /**
   * So many days from the calendar's day on, or the whole week or month it is in. Default: the days that
   * the calendar's view has, which are 30 for the view `"agenda"`.
   */
  span?: "month" | "week" | number | undefined;
  /** Whether each day has a heading, or each week. Default `"day"`. */
  group?: "day" | "week" | undefined;
  /** Rows of 48px and more, or of 32px. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** Days without events are there too. Default `false`: only today is. */
  showEmptyDays?: boolean | undefined;
  /** Only the next few that aren't over, for a small panel. Default: all. */
  limit?: number | undefined;
  /** Puts an event of several days under each of them. Default `true`, and `false` with a `limit`. */
  repeatLong?: boolean | undefined;
  /** The level of the days among the headings of the page. Default `3`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Draws what stands beside the time in place of the title. Default: the calendar's own `renderEvent`. */
  renderEvent?:
    | ((event: CalendarEvent<Data>, details: EventCalendarRenderDetails) => ReactNode)
    | undefined;
  /** What stands below the title: where it is, for example. */
  renderDetails?: ((event: CalendarEvent<Data>) => ReactNode) | undefined;
  /** What stands at the end of the row and is pressed by itself: a button, or who comes. */
  renderEnd?: ((event: CalendarEvent<Data>) => ReactNode) | undefined;
  /** The address of an event, which makes its row a link. */
  hrefFor?: ((event: CalendarEvent<Data>) => string | undefined) | undefined;
  /** Draws those links with your router's own: `({ href }) => <Link href={href} />`. */
  renderLink?: ((link: { href: string; event: CalendarEvent<Data> }) => ReactElement) | undefined;
  /** What stands there when there are no events at all. Default "Nothing planned". */
  emptyText?: ReactNode | undefined;
  /** A button below it. */
  emptyAction?: ReactNode | undefined;
  /**
   * Somebody comes to the end, or presses the button there: load later events and give a longer `span`.
   * A promise that fails shows an error. Leave it out when nothing comes later.
   */
  onReachEnd?: Load | undefined;
  /**
   * How often `onReachEnd` runs by itself as people come near the end: always, never, or so many times,
   * so that they get to what is below the list. Default `true`.
   */
  autoLoad?: boolean | number | undefined;
  /** Somebody presses the button at the start: load earlier events and give an earlier day. */
  onShowEarlier?: Load | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof EventCalendarAgendaLabels]?: EventCalendarAgendaLabels[Name] | undefined }
    | undefined;
}

export type EventCalendarAgendaProps<Data = unknown> = EventCalendarAgendaOwnProps<Data> &
  Omit<HTMLAttributes<HTMLElement>, keyof EventCalendarAgendaOwnProps | "children">;

const DAY = 1440;
const dayAndMonth = { day: "numeric", month: "long" } as const;

const tones: Record<EventCalendarTone, string> = {
  ...toneRing,
  "chart-1": "[--glowyx-tone:--theme(--color-chart-1)]",
  "chart-2": "[--glowyx-tone:--theme(--color-chart-2)]",
  "chart-3": "[--glowyx-tone:--theme(--color-chart-3)]",
  "chart-4": "[--glowyx-tone:--theme(--color-chart-4)]",
  "chart-5": "[--glowyx-tone:--theme(--color-chart-5)]",
};

/** The day it begins with, in a calendar that stands on `date`, and what the calendar has to know. */
function spanOf(
  span: "month" | "week" | number,
  date: PlainDate | null,
  weekStartsOn: Weekday,
): { told: EventCalendarSpan; start: PlainDate; end: PlainDate } | null {
  if (!date) return null;
  if (span === "week") {
    const start = startOfWeek(date, weekStartsOn);
    return { told: { unit: "week" }, start, end: addDays(start, 6) };
  }
  if (span === "month") {
    const start = `${monthOf(date)}-01`;
    const range = { start, end: addDays(addMonths(start, 1), -1) };
    // Without the days around it, which the weeks of a grid have.
    return { told: { unit: "month", range }, ...range };
  }
  const count = Math.max(1, Math.trunc(span) || 1);
  return { told: { unit: "day", count }, start: date, end: addDays(date, count - 1) };
}

/** What every row reads. */
interface Agenda
  extends Pick<
    EventCalendarAgendaOwnProps,
    "renderEvent" | "renderDetails" | "renderEnd" | "hrefFor" | "renderLink"
  > {
  calendar: UseEventCalendarReturn;
  words: OwnLabels;
  isCompact: boolean;
  hasWeeks: boolean;
}

/** When an event is, in the one or two lines of its column. */
function linesOf({ span, day, days, isSince, isWhole }: AgendaRow, agenda: Agenda): string[] {
  const { calendar, words } = agenda;
  const { locale, hourCycle } = calendar.settings;
  const { allDay, long, startDate, endDate, startMinute, endMinute } = span;
  const timeOf = (minute: number) => formatTimeOfDay(minutesToTime(minute), { locale, hourCycle });
  if (isWhole) {
    const parts = { day: "numeric", month: "short" } as const;
    return [formatDateRange({ start: startDate, end: endDate }, { locale, parts })];
  }
  if (long) {
    const lines: string[] = [];
    if (!allDay && day === 1 && startMinute > 0) lines.push(timeOf(startMinute));
    if (!allDay && day === days && endMinute < DAY) lines.push(words.until(timeOf(endMinute)));
    if (isSince) lines.push(words.since(formatDate(startDate, { locale, parts: dayAndMonth })));
    else if (days > 1) lines.push(words.dayOf(day, days));
    return lines.length > 0 ? lines : [calendar.labels.allDay];
  }
  if (isSince) return [words.until(timeOf(endMinute))];
  const isOneDay = startDate === endDate && endMinute < DAY;
  if (isOneDay && startMinute === endMinute) return [timeOf(startMinute)];
  if (!isOneDay || hourCycle === 24) return [`${timeOf(startMinute)} – ${timeOf(endMinute)}`];
  // "9:00–10:30 AM": a clock to 12 says the half of the day once when both ends are in it.
  const momentOf = (minute: number) => `1970-01-01T${minutesToTime(minute)}`;
  const range = { start: momentOf(startMinute), end: momentOf(endMinute) };
  const parts = { hour: "numeric", minute: "2-digit" } as const;
  return [formatDateRange(range, { locale, hourCycle, parts })];
}

/** The places of a row. Where there is little room the time stands above the title. */
const places = {
  days: "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'bar_time_end''bar_title_end''bar_details_end'] @md/event-calendar-agenda:grid-cols-[9rem_auto_minmax(0,1fr)_auto] @md/event-calendar-agenda:[grid-template-areas:'time_bar_title_end''time_bar_details_end']",
  weeks:
    "grid-cols-[2.75rem_auto_minmax(0,1fr)_auto] [grid-template-areas:'date_bar_time_end''date_bar_title_end''date_bar_details_end'] @md/event-calendar-agenda:grid-cols-[4rem_9rem_auto_minmax(0,1fr)_auto] @md/event-calendar-agenda:[grid-template-areas:'date_time_bar_title_end''date_time_bar_details_end']",
};
const rowClasses = ({ hasWeeks, isCompact }: Agenda) =>
  cn(
    "relative grid break-inside-avoid items-start gap-x-3 rounded-md px-2",
    hasWeeks ? places.weeks : places.days,
    isCompact ? "min-h-8 py-1.5" : "min-h-12 content-center py-2.5",
  );
// The lines are as wide as their words, so that Arabic ones begin where the others do.
const timeClasses =
  "flex min-w-0 flex-wrap gap-x-2 text-muted-foreground tabular-nums [grid-area:time] @md/event-calendar-agenda:flex-col @md/event-calendar-agenda:items-start";

/** The day of a row in a week. */
function RowDate({ agenda, date }: { agenda: Agenda; date: PlainDate | null }) {
  const { today, settings } = agenda.calendar;
  const { locale } = settings;
  const isToday = date !== null && date === today;
  return (
    <span
      aria-hidden="true"
      data-slot="event-calendar-agenda-date"
      data-today={isToday ? "" : undefined}
      className={cn(
        "flex flex-col gap-x-1.5 [grid-area:date] @md/event-calendar-agenda:flex-row",
        isToday && "font-semibold",
      )}
    >
      {date && (
        <>
          <span
            data-slot="event-calendar-agenda-weekday"
            className="text-muted-foreground"
            suppressHydrationWarning
          >
            {formatDate(date, { locale, parts: { weekday: "short" } })}
          </span>{" "}
          <span
            data-slot="event-calendar-agenda-day"
            className="tabular-nums"
            suppressHydrationWarning
          >
            {new Intl.NumberFormat(locale).format(Number(date.slice(8)))}
          </span>
        </>
      )}
    </span>
  );
}

/** An event under its day. */
function Row({ agenda, row, date }: { agenda: Agenda; row: AgendaRow; date: PlainDate | null }) {
  const { calendar, words, isCompact, renderEvent, renderDetails, renderEnd } = agenda;
  const { view, onEventPress, settings } = calendar;
  const { event, state, day, days } = row;
  const tone = calendar.toneOf(event);
  const href = agenda.hrefFor?.(event);
  const isLink = href !== undefined;
  const isPressable = isLink || onEventPress !== undefined;
  const isOver = state === "over";
  const details = renderDetails?.(event);
  const end = renderEnd?.(event);

  const name = [calendar.nameOf(event)];
  if (days > 1 && !row.isWhole) name.push(words.dayOf(day, days));
  if (isOver) name.push(words.over);
  if (state === "now" && !row.span.long) name.push(words.now);

  const title = usePart(
    isLink ? "a" : isPressable ? "button" : "span",
    "event-calendar-agenda-title",
    cn(
      "min-w-0 text-start font-medium no-underline [grid-area:title] focus-visible:outline-hidden",
      isOver ? "text-muted-foreground" : "text-foreground",
      // The whole row takes the press, and wears the ring inside its edge, where nothing cuts it off.
      isPressable &&
        "cursor-(--glowyx-cursor-action,pointer) after:absolute after:inset-0 after:rounded-md focus-visible:after:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:after:inset-ring-ring forced-colors:focus-visible:after:outline-[3px] forced-colors:focus-visible:after:-outline-offset-3 forced-colors:focus-visible:after:outline-[Highlight]",
      // Below the heading that stays at the top, and not under it.
      isPressable &&
        "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))_+_5rem)]",
    ),
    {
      ...(isLink
        ? agenda.renderLink
          ? { render: agenda.renderLink({ href, event }) }
          : { href }
        : isPressable && {
            type: "button",
            onClick: ({ currentTarget, nativeEvent }: MouseEvent<HTMLElement>) =>
              onEventPress?.(event, { element: currentTarget, event: nativeEvent, view }),
          }),
      children: (
        <>
          <span data-slot="event-calendar-agenda-name" className="sr-only" suppressHydrationWarning>
            {name.join(", ")}
          </span>
          <span
            aria-hidden="true"
            data-slot="event-calendar-agenda-look"
            className="wrap-anywhere block min-w-0"
          >
            {(renderEvent ?? calendar.renderEvent)?.(event, {
              view,
              compact: isCompact,
              time: eventStartText(event, settings),
            }) ?? <bdi>{event.title}</bdi>}
          </span>
        </>
      ),
    } as PartProps<"a">,
    null as unknown as ForwardedRef<HTMLElement>,
  );

  return (
    <li
      data-slot="event-calendar-agenda-item"
      data-event-id={event.id}
      data-tone={tone}
      data-state={state ?? undefined}
      className={cn(
        rowClasses(agenda),
        tones[tone],
        isPressable && "hover:bg-muted",
        // A new day of a week.
        date && "not-first:mt-2",
      )}
    >
      {agenda.hasWeeks && <RowDate agenda={agenda} date={date} />}
      <span aria-hidden="true" data-slot="event-calendar-agenda-time" className={timeClasses}>
        {linesOf(row, agenda).map((line) => (
          <bdi key={line} suppressHydrationWarning>
            {line}{" "}
          </bdi>
        ))}
      </span>
      <span
        aria-hidden="true"
        data-slot="event-calendar-agenda-bar"
        className={cn(
          "w-[3px] self-stretch rounded-full bg-(--glowyx-tone) [grid-area:bar] [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
          isOver && "opacity-50",
        )}
      />
      {title}
      {details != null && details !== false && (
        <div
          data-slot="event-calendar-agenda-details"
          className="wrap-anywhere min-w-0 text-muted-foreground text-xs [grid-area:details] [&_:is(a,button)]:relative [&_:is(a,button)]:z-1"
        >
          {details}
        </div>
      )}
      {end != null && end !== false && (
        <div
          data-slot="event-calendar-agenda-end"
          className="relative z-1 flex items-center gap-2 self-center [grid-area:end]"
        >
          {end}
        </div>
      )}
    </li>
  );
}

/** The line between what has begun today and what comes. */
function NowLine({ agenda, now }: { agenda: Agenda; now: number }) {
  const { locale, hourCycle, timeZone } = agenda.calendar.settings;
  const time = toWallTime(now, timeZone).slice(11, 16);
  return (
    <li
      aria-hidden="true"
      data-slot="event-calendar-agenda-now"
      className={cn(
        "grid items-center gap-x-3 px-2 text-destructive text-xs tabular-nums",
        agenda.hasWeeks
          ? "grid-cols-[2.75rem_auto_minmax(0,1fr)] @md/event-calendar-agenda:grid-cols-[4rem_9rem_minmax(0,1fr)] before:content-['']"
          : "grid-cols-[auto_minmax(0,1fr)] @md/event-calendar-agenda:grid-cols-[9rem_minmax(0,1fr)]",
      )}
    >
      <bdi data-slot="event-calendar-agenda-now-time" className="justify-self-start">
        {formatTimeOfDay(time, { locale, hourCycle })}
      </bdi>
      <span
        data-slot="event-calendar-agenda-now-line"
        className="relative h-0.5 bg-destructive before:absolute before:-start-1 before:top-1/2 before:size-2.5 before:-translate-y-1/2 before:rounded-full before:bg-inherit forced-colors:bg-[Highlight]"
      />
    </li>
  );
}

/** The rows of a day, with the line for now among them. */
function rowsOf(agenda: Agenda, { date, rows, line }: AgendaDay, now: number | null) {
  const seen = new Set<string>();
  const drawn: ReactElement[] = rows.map((row, i) => {
    const { id } = row.event;
    // An app that gives two events one id shall see both of them.
    const key = `${date} ${id}${seen.has(id) ? ` ${i}` : ""}`;
    seen.add(id);
    return <Row key={key} {...{ agenda, row }} date={i === 0 ? date : null} />;
  });
  if (line !== null && now !== null) {
    drawn.splice(line, 0, <NowLine key="now" agenda={agenda} now={now} />);
  }
  return drawn;
}

interface GroupProps {
  agenda: Agenda;
  /** The first day of it. */
  date: PlainDate;
  isCurrent: boolean;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  heading: ReactNode;
  children: ReactNode;
  /** Without rows it is no list. */
  isList: boolean;
}

/** A day or a week: its heading, which stays at the top while its events pass, and its list. */
function Group({ agenda, date, isCurrent, level, heading, children, isList }: GroupProps) {
  const id = useId();
  const Heading = `h${level}` as "h3";
  return (
    <div
      data-slot="event-calendar-agenda-group"
      data-date={date}
      data-current={isCurrent ? "" : undefined}
      className="min-w-0 rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <Heading
        id={id}
        aria-current={isCurrent ? "date" : undefined}
        data-slot="event-calendar-agenda-heading"
        className={cn(
          "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-10 m-0 flex break-after-avoid flex-wrap items-baseline gap-x-2 border-border border-b bg-(--glowyx-event-calendar-agenda-surface) px-(--glowyx-event-calendar-agenda-inset) font-normal print:static",
          agenda.isCompact ? "py-1.5" : "py-2",
        )}
      >
        {heading}
      </Heading>
      {isList ? (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
          role="list"
          aria-labelledby={id}
          data-slot="event-calendar-agenda-list"
          className={cn(
            "m-0 flex list-none flex-col p-0 px-[calc(var(--glowyx-event-calendar-agenda-inset)-0.5rem)]",
            agenda.isCompact ? "pt-0.5 pb-2" : "pt-1 pb-4",
          )}
        >
          {children}
        </ul>
      ) : (
        children
      )}
    </div>
  );
}

const Nothing = ({ agenda }: { agenda: Agenda }) => (
  <p
    data-slot="event-calendar-agenda-nothing"
    className={cn(
      "m-0 px-(--glowyx-event-calendar-agenda-inset) text-muted-foreground",
      agenda.isCompact ? "pt-2 pb-3" : "pt-3.5 pb-6",
    )}
  >
    {agenda.words.nothing}
  </p>
);

/** The shape of two days, while nobody knows what is on them. */
const Sketch = ({ isCompact }: { isCompact: boolean }) => (
  <div
    data-slot="event-calendar-agenda-sketch"
    className="flex flex-col gap-4 px-(--glowyx-event-calendar-agenda-inset) py-3"
  >
    {["w-2/5", "w-3/5", "", "w-1/2", "w-1/3"].map((width) =>
      width ? (
        <div key={width} data-slot="event-calendar-agenda-sketch-row" className="flex gap-3">
          <Skeleton className={cn("w-24 shrink-0", isCompact ? "h-4" : "h-5")} />
          <Skeleton className={cn(isCompact ? "h-4" : "h-5", width)} />
        </div>
      ) : (
        <Skeleton key="heading" className="mt-2 h-6 w-32" />
      ),
    )}
  </div>
);

interface ListProps
  extends Omit<EventCalendarAgendaOwnProps, keyof AloneProps<unknown> | "events" | "from"> {
  /** There is no calendar around it that one could see. */
  isAlone: boolean;
}

/** All that is in it. It reads what it draws from the EventCalendar around it. */
function List({
  span: wanted,
  group = "day",
  density = "comfortable",
  showEmptyDays = false,
  limit,
  repeatLong,
  headingLevel = 3,
  renderEvent,
  renderDetails,
  renderEnd,
  hrefFor,
  renderLink,
  emptyText,
  emptyAction,
  onReachEnd,
  autoLoad = true,
  onShowEarlier,
  labels,
  isAlone,
}: ListProps) {
  const { date, settings: outer } = useEventCalendar();
  const own = wanted === undefined ? null : spanOf(wanted, date, outer.weekStartsOn);
  const calendar = useEventCalendar(own?.told);
  const { events, today, loading, settings } = calendar;
  const { locale, timeZone, weekStartsOn } = settings;
  const now = useNow({ now: settings.now });
  const { start, end } = own ?? calendar.range ?? {};
  const words = { ...english, ...labels } as OwnLabels;
  const isCompact = density === "compact";
  const agenda: Agenda = {
    ...{ calendar, words, isCompact, hasWeeks: group === "week" },
    ...{ renderEvent, renderDetails, renderEnd, hrefFor, renderLink },
  };

  const days = useMemo(
    () =>
      start && end
        ? agendaDays(events, {
            ...{ start, end, timeZone, today, now, showEmptyDays, limit, repeatLong },
          })
        : [],
    [events, start, end, timeZone, today, now, showEmptyDays, limit, repeatLong],
  );
  const count = useMemo(
    () => new Set(days.flatMap(({ rows }) => rows.map(({ event }) => event))).size,
    [days],
  );

  // ---- What a press on one of the two buttons has brought. It is drawn some time after the answer.

  const { announce, region } = useAnnounce();
  const asked = useRef<{ count: number; days: string } | null>(null);
  const shown = `${start} ${end}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the words are new in each render
  useEffect(() => {
    const before = asked.current;
    if (!before || loading || (before.count === count && before.days === shown)) return;
    const added = Math.max(0, count - before.count);
    // Without a word that they are on their way, events may still come after the days.
    asked.current = added > 0 ? null : { count, days: shown };
    announce(words.added(added));
    // eslint-disable-next-line -- the words are new in each render
  }, [loading, count, shown, announce]);
  const list = useRef<HTMLDivElement>(null);
  const load = (at: "start" | "end", onLoad: Load | undefined, text: string, day?: PlainDate) =>
    onLoad &&
    day && (
      <LoadMore
        at={at}
        auto={at === "end" && autoLoad}
        list={list}
        hasMore
        loading={loading}
        loaded={count}
        variant="progress"
        onLoadMore={async (options) => {
          asked.current = { count, days: shown };
          await onLoad(options);
        }}
        labels={{
          load: text,
          loading: calendar.labels.loading,
          retry: words.retry,
          error: words.error,
          count: () =>
            (at === "end" ? words.upTo : words.from)(
              formatDate(day, { locale, dateStyle: "long" }),
            ),
          // Said above, also when none have come.
          added: () => "",
        }}
        className={cn(
          "print:hidden",
          at === "start" && "[&>[data-slot=load-more-progress]]:order-1",
        )}
      />
    );

  // ---- What stands there.

  /** The year of another date is worth a word. */
  const year = (today ?? start ?? "").slice(0, 4);
  const dayHeading = (day: PlainDate) => {
    const nearDay = today !== null && Math.abs(daysBetween(today, day)) < 2;
    return (
      <>
        <span
          aria-hidden="true"
          data-slot="event-calendar-agenda-number"
          className={cn(
            "inline-flex h-8 min-w-8 items-center font-medium tabular-nums",
            isCompact ? "text-lg" : "text-xl",
            day === today &&
              "-ms-1 me-1 justify-center rounded-full bg-(--glowyx-event-calendar-today-fill,--theme(--color-primary)) text-primary-foreground",
          )}
          suppressHydrationWarning
        >
          {new Intl.NumberFormat(locale).format(Number(day.slice(8)))}
        </span>{" "}
        {nearDay && (
          <>
            <span data-slot="event-calendar-agenda-near" className="font-medium">
              {dayLabel(day, { today, locale })}
            </span>{" "}
          </>
        )}
        <span data-slot="event-calendar-agenda-full" className="sr-only" suppressHydrationWarning>
          {formatDate(day, { locale, dateStyle: "full" })}
        </span>
        <span
          aria-hidden="true"
          data-slot="event-calendar-agenda-weekday"
          className={nearDay ? "text-muted-foreground" : "font-medium"}
          suppressHydrationWarning
        >
          {formatDate(day, { locale, parts: { weekday: "long" } })}
        </span>
        {!nearDay && (
          <>
            {" "}
            <span
              aria-hidden="true"
              data-slot="event-calendar-agenda-month"
              className="text-muted-foreground"
              suppressHydrationWarning
            >
              {formatDate(day, {
                locale,
                parts: { month: "long", ...(day.startsWith(year) ? {} : { year: "numeric" }) },
              })}
            </span>
          </>
        )}
      </>
    );
  };

  const weekHeading = (first: PlainDate, last: PlainDate) => {
    const isOther = !first.startsWith(year) && !last.startsWith(year);
    const { week } = weekOf(first, { weekStartsOn, minimalDays: weekStartsOn === 1 ? 4 : 1 });
    return (
      <>
        <span
          data-slot="event-calendar-agenda-range"
          className={cn("min-w-0 font-medium", isCompact ? "text-lg" : "text-xl")}
          suppressHydrationWarning
        >
          {formatDateRange(
            { start: first, end: last },
            { locale, parts: { ...dayAndMonth, ...(isOther ? { year: "numeric" } : {}) } },
          )}
        </span>{" "}
        <span data-slot="event-calendar-agenda-week" className="text-muted-foreground">
          {settings.labels.week(week)}
        </span>
      </>
    );
  };

  let content: ReactNode;
  if (!start || (loading && count === 0)) content = <Sketch isCompact={isCompact} />;
  else if (count === 0) {
    content = (
      <div
        data-slot="event-calendar-agenda-empty"
        className="flex flex-col items-center gap-3 px-4 py-10 text-center text-muted-foreground"
      >
        <p data-slot="event-calendar-agenda-empty-text" className="m-0 text-balance">
          {emptyText ?? words.nothing}
        </p>
        {emptyAction}
      </div>
    );
  } else if (group === "week") {
    content = agendaWeeks(days, weekStartsOn).map(({ start: first, end: last, days }) => (
      <Group
        key={first}
        {...{ agenda, date: first, level: headingLevel }}
        isCurrent={today !== null && first <= today && today <= last}
        heading={weekHeading(first, last)}
        isList
      >
        {days.flatMap((day) =>
          day.rows.length > 0
            ? rowsOf(agenda, day, now)
            : [
                <li
                  key={day.date}
                  data-slot="event-calendar-agenda-item"
                  className={rowClasses(agenda)}
                >
                  <RowDate agenda={agenda} date={day.date} />
                  <span
                    data-slot="event-calendar-agenda-nothing"
                    className="col-span-3 text-muted-foreground"
                  >
                    <span
                      data-slot="event-calendar-agenda-full"
                      className="sr-only"
                      suppressHydrationWarning
                    >
                      {formatDate(day.date, { locale, dateStyle: "full" })}{" "}
                    </span>
                    {words.nothing}
                  </span>
                </li>,
              ],
        )}
      </Group>
    ));
  } else {
    content = days.map((day) => (
      <Group
        key={day.date}
        {...{ agenda, date: day.date, level: headingLevel }}
        isCurrent={day.date === today}
        heading={dayHeading(day.date)}
        isList={day.rows.length > 0}
      >
        {day.rows.length > 0 ? rowsOf(agenda, day, now) : <Nothing agenda={agenda} />}
      </Group>
    ));
  }

  return (
    <div
      data-slot="event-calendar-agenda-body"
      className="@container/event-calendar-agenda relative isolate min-w-0"
    >
      {load("start", onShowEarlier, words.earlier, start)}
      <div ref={list} data-slot="event-calendar-agenda-days" className="min-w-0">
        {content}
      </div>
      {load("end", onReachEnd, words.later, end)}
      {isAlone && loading && (
        <span role="status" data-slot="event-calendar-agenda-loading" className="sr-only">
          {calendar.labels.loading}
        </span>
      )}
      {region}
    </div>
  );
}

const Root = forwardRef<HTMLElement, EventCalendarAgendaProps>(function EventCalendarAgenda(
  {
    events,
    from,
    calendars,
    onEventPress,
    loading,
    size,
    locale,
    timeZone,
    weekStartsOn,
    hourCycle,
    now,
    span,
    group = "day",
    density = "comfortable",
    showEmptyDays,
    limit,
    repeatLong,
    headingLevel,
    renderEvent,
    renderDetails,
    renderEnd,
    hrefFor,
    renderLink,
    emptyText,
    emptyAction,
    onReachEnd,
    autoLoad,
    onShowEarlier,
    labels,
    className,
    ...props
  },
  ref,
) {
  const list = (
    <List
      {...{ span, group, density, showEmptyDays, limit, repeatLong, headingLevel, labels }}
      {...{ renderEvent, renderDetails, renderEnd, hrefFor, renderLink, emptyText, emptyAction }}
      {...{ onReachEnd, autoLoad, onShowEarlier }}
      isAlone={events !== undefined}
    />
  );
  const own = {
    "data-slot": "event-calendar-agenda",
    "data-group": group,
    "data-density": density,
    ...props,
  };
  if (!events) {
    return (
      <div
        ref={ref as Ref<HTMLDivElement>}
        {...own}
        className={cn(
          "min-w-0 [--glowyx-event-calendar-agenda-inset:1rem] [--glowyx-event-calendar-agenda-surface:--theme(--color-card)]",
          className,
        )}
      >
        {list}
      </div>
    );
  }
  return (
    <EventCalendar
      ref={ref}
      {...{ events, calendars, onEventPress, loading, size }}
      {...{ locale, timeZone, weekStartsOn, hourCycle, now, labels }}
      date={from}
      views={["agenda"]}
      editable={false}
      shortcuts={false}
      aria-busy={loading || undefined}
      // It has no title that could name it.
      aria-labelledby={undefined}
      {...own}
      className={cn(
        "w-full rounded-none border-0 bg-transparent text-inherit shadow-none",
        // The colour that a heading covers the events with. On another surface give it that one.
        "[--glowyx-event-calendar-agenda-inset:0.5rem] [--glowyx-event-calendar-agenda-surface:--theme(--color-background)] in-data-[slot=card]:[--glowyx-event-calendar-agenda-surface:--theme(--color-card)] in-data-[slot=dialog-content]:[--glowyx-event-calendar-agenda-surface:--theme(--color-popover)]",
        className,
      )}
    >
      {list}
    </EventCalendar>
  );
});

/**
 * Events as a list, each under the day it is on, inside an EventCalendar or alone with `events` of its
 * own. Every other prop goes to the element around the list.
 */
// forwardRef loses the type of the events' data, which the functions are given.
export const EventCalendarAgenda = Root as unknown as <Data = unknown>(
  props: EventCalendarAgendaProps<Data> & RefAttributes<HTMLElement>,
) => ReactElement;
