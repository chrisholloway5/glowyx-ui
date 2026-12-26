"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import {
  laneOver,
  type UseEventCalendarDragReturn,
  useEventCalendarDrag,
} from "../../hooks/use-event-calendar-drag.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useRovingFocus } from "../../hooks/use-roving-focus.js";
import { formatDate, formatDateRange, formatTimeOfDay } from "../../lib/date-format.js";
import {
  addDays,
  daysBetween,
  minutesToTime,
  type PlainDate,
  startOfWeek,
  type Weekday,
} from "../../lib/date-utils.js";
import type { EventSlot } from "../../lib/event-drag-math.js";
import {
  type CalendarEvent,
  type DayEventBox,
  eventSpan,
  eventsOnDay,
  fitEventLanes,
  layoutDayEvents,
  layoutWeekEvents,
  type WeekEventBar,
} from "../../lib/event-layout.js";
import { gridSpan, slotLength } from "../../lib/time-grid-rows.js";
import {
  isSameTimeZone,
  localTimeZone,
  type TimeZoneId,
  timeZoneLabel,
  timeZoneOffset,
  toInstant,
  toWallTime,
} from "../../lib/time-zone.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import {
  EventCalendarEvent,
  type EventCalendarEventProps,
  type EventCalendarSpan,
  type UseEventCalendarReturn,
  useEventCalendar,
} from "./event-calendar.js";
import { EventCalendarMore } from "./event-calendar-more.js";
import {
  TimeGrid,
  TimeGridAllDay,
  type TimeGridBar,
  TimeGridColumn,
  TimeGridHeader,
  type TimeGridItem,
  type TimeGridLabels,
  TimeGridNow,
  type TimeGridOwnProps,
  type TimeGridPickDetails,
} from "./time-grid.js";

/** A time behind the events, such as a holiday or when somebody is away. */
export interface EventCalendarBackground {
  /** A day, or a time in one of the forms that events have. */
  start: string;
  /** The last day, or the moment at which it is over. */
  end: string;
  label?: string | undefined;
  /** Default `"default"`. */
  tone?: Tone | undefined;
}

/** All words that the view writes, besides those of the calendar around it. */
export interface EventCalendarWeekLabels extends TimeGridLabels {
  /** The events of whole days there is no room for. "2 more". */
  more: (count: number) => string;
  /** The button that widens the hours to the events before them. "2 earlier". */
  earlier: (count: number) => string;
  /** The same at the end of the day. "2 later". */
  later: (count: number) => string;
  /** Names the grid when its hours aren't the reader's own, or are those of two zones. */
  zone: (days: string, zone: string, second: string | undefined) => string;
  /** Stands below the hours of two zones when the clocks of one change in these days. */
  zoneDay: (second: string, day: string) => string;
}

const english: EventCalendarWeekLabels = {
  allDay: "All day",
  slot: (day, time) => `${day}, ${time}`,
  today: (day) => `${day}, today`,
  missing: (slot) => `${slot}, doesn’t exist, as the clocks go forward`,
  repeated: (slot, first, second) => `${slot}, comes twice, in ${first} and ${second}`,
  range: (start, end) => `${start} – ${end}`,
  more: (count) => `${count} more`,
  earlier: (count) => `${count} earlier`,
  later: (count) => `${count} later`,
  zone: (days, zone, second) =>
    `${days}, times in ${zone}${second ? `, with those in ${second} beside them` : ""}`,
  zoneDay: (second, day) =>
    `The clocks change in these days. The hours in ${second} are those of ${day}.`,
};

export interface EventCalendarWeekOwnProps
  extends Pick<
    TimeGridOwnProps,
    "businessHours" | "endHour" | "hourHeight" | "scrollTo" | "slotMinutes" | "startHour"
  > {
  /**
   * How many days, 1 to 7. Seven begin on the first day of the week, fewer on the day itself. `"work"`
   * is the week without the days off. Default `7`.
   */
  days?: number | "work" | undefined;
  /** Starts and ends of events are put on multiples of so many minutes. Default `15`. */
  snapMinutes?: number | undefined;
  /** Adds the hours of another zone, such as that of the people one calls. */
  secondTimeZone?: TimeZoneId | undefined;
  /** Times that lie behind the events. */
  background?: readonly EventCalendarBackground[] | undefined;
  /** How many rows of events that take whole days there are, with the count of the rest. Default `3`. */
  maxAllDay?: number | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof EventCalendarWeekLabels]?: EventCalendarWeekLabels[Name] | undefined }
    | undefined;
}

export type EventCalendarWeekProps = EventCalendarWeekOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof EventCalendarWeekOwnProps | "children">;

const DAY = 1440;
/** The least height of an event in px, so that a finger finds it. */
const LEAST = 24;

const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;
const daysFrom = (date: PlainDate, count: number) =>
  Array.from({ length: count }, (_, day) => addDays(date, day));

/** The days that are shown, and what the calendar has to know of them. */
function shownDays(
  days: number | "work",
  date: PlainDate,
  { weekStartsOn, weekend }: UseEventCalendarReturn["settings"],
): { dates: PlainDate[]; span: EventCalendarSpan } {
  const count = days === "work" ? 7 : Math.min(7, Math.max(1, Math.trunc(days) || 1));
  if (count < 7) return { dates: daysFrom(date, count), span: { unit: "day", count } };
  const week = daysFrom(startOfWeek(date, weekStartsOn), 7);
  const work = week.filter((day) => !weekend.includes(weekdayOf(day)));
  if (days !== "work" || work.length === 0) return { dates: week, span: { unit: "week" } };
  const range = { start: work[0] ?? date, end: work.at(-1) ?? date };
  return { dates: work, span: { unit: "week", range } };
}

/** The minutes of an event that fall on a day, by the clock on the wall. */
function minutesOn(event: CalendarEvent, date: PlainDate, zone: TimeZoneId) {
  const { startDate, endDate, startMinute, endMinute } = eventSpan(event, zone);
  return { from: startDate < date ? 0 : startMinute, to: endDate > date ? DAY : endMinute };
}

interface Hours {
  /** The minutes that are shown. */
  start: number;
  end: number;
  /** The height of an hour in px. */
  px: number;
}

/**
 * The events of a day: those between the hours that are shown, side by side, and those before and
 * after them. One that is cut at the first or the last hour has its least height inside them.
 */
function sortDay<Event extends CalendarEvent>(
  events: readonly Event[],
  date: PlainDate,
  zone: TimeZoneId,
  { start, end, px }: Hours,
) {
  const least = Math.ceil((LEAST * 60) / px);
  const [before, after]: [Event[], Event[]] = [[], []];
  /** Each event as a box between the hours, which is what is laid out. */
  const cut = new Map<
    CalendarEvent,
    Pick<DayEventBox<Event>, "event" | "startsBefore" | "endsAfter">
  >();
  for (const event of eventsOnDay(events, date, zone)) {
    if (eventSpan(event, zone).long) continue;
    const { from, to } = minutesOn(event, date, zone);
    if (to <= start && from < start) before.push(event);
    else if (from >= end) after.push(event);
    else {
      const [first, last] = [Math.max(from, start), Math.min(to, end)];
      const height = Math.max(last - first, least);
      const top = Math.max(start, Math.min(first, end - height));
      const at = (minute: number) =>
        `${addDays(date, Math.floor(minute / DAY))}T${minutesToTime(minute)}`;
      const { startDate, endDate } = eventSpan(event, zone);
      cut.set(
        { id: event.id, title: "", start: at(top), end: at(top + height) },
        {
          event,
          startsBefore: startDate < date || from < start,
          endsAfter: endDate > date || to > end,
        },
      );
    }
  }
  const boxes = layoutDayEvents([...cut.keys()], date, "UTC", { minMinutes: 1 });
  return {
    before,
    after,
    inside: boxes.flatMap((box): DayEventBox<Event>[] => {
      const own = cut.get(box.event);
      return own ? [{ ...box, ...own }] : [];
    }),
  };
}

/** What the parts of the view share. */
interface Week {
  calendar: UseEventCalendarReturn;
  drag: UseEventCalendarDragReturn<unknown>;
  words: EventCalendarWeekLabels;
  dates: readonly PlainDate[];
  hours: Hours;
  /** The whole name of a day. */
  dayName: (date: PlainDate) => string;
  /** From when to when, for one that is on its way. */
  timesOf: (event: CalendarEvent) => string;
  /** Draws a new event, from a press in an empty place. */
  onPointerDown: ((down: PointerEvent<HTMLElement>) => void) | undefined;
  /** Shows the hours of some events of a day, and goes to the first of them. */
  widen: (events: readonly CalendarEvent[], date: PlainDate) => void;
}

type Edge = "start" | "end";
const handles = {
  hours: {
    start: "inset-x-0 top-0 h-1.5 cursor-ns-resize after:top-0.5",
    end: "inset-x-0 bottom-0 h-1.5 cursor-ns-resize after:bottom-0.5",
  },
  days: {
    start: "inset-y-0 start-0 w-1.5 cursor-ew-resize",
    end: "inset-y-0 end-0 w-1.5 cursor-ew-resize",
  },
};

/** An event with all that a pointer and the keys do to it. */
function WeekEvent({
  week: { calendar, drag },
  event,
  edges,
  along = "hours",
  children,
  ...props
}: {
  week: Week;
  event: CalendarEvent;
  /** The ends that can be taken hold of. */
  edges?: readonly Edge[] | undefined;
  along?: keyof typeof handles | undefined;
} & Omit<EventCalendarEventProps, "event">) {
  // One that is only being drawn or saved is no event of the app yet, so nobody can open it.
  const isNew = !calendar.events.some(({ id }) => id === event.id);
  return (
    <EventCalendarEvent
      event={event}
      {...props}
      {...drag.getEventProps(event)}
      {...(drag.isSaving(event) && { "data-pending": "" })}
      {...(isNew && { onClick: (press) => press.preventDefault() })}
    >
      {children}
      {edges?.map((edge) => (
        <span
          key={edge}
          data-slot="event-calendar-week-handle"
          data-edge={edge}
          {...drag.getHandleProps(event, edge)}
          className={cn(
            "absolute after:absolute after:inset-x-0 after:mx-auto after:h-0.5 after:w-5 after:rounded-full after:bg-current after:opacity-0 group-hover/event:after:opacity-50",
            handles[along][edge],
          )}
        />
      ))}
    </EventCalendarEvent>
  );
}

/** What is left in the old place of an event that is on its way. */
const origin = (
  <div
    aria-hidden="true"
    data-slot="event-calendar-week-origin"
    className="rounded-md border border-muted-foreground/60 border-dashed"
  />
);

/** The height of a line of text in an event, in px at a root font size of 16 px. */
const LINE = 16;

/** An event among the hours. */
function HourEvent({ week, box }: { week: Week; box: DayEventBox }) {
  const { calendar, drag, hours, timesOf } = week;
  const { event, startsBefore, endsAfter, column, columns, span } = box;
  const [isNear, setIsNear] = useState(false);
  const isLifted = drag.lifted?.id === event.id;

  // Its place without the gap around it, and how much text fits in there.
  const room = (box.height / 60) * hours.px - 2;
  const isLine = room < 2.5 * LINE;
  const lines = Math.floor((room - LINE / 2) / LINE);
  const isCovered = span < columns;
  // Only over its own place. So the pointer comes to the events beside it, which it covers.
  const come = ({ currentTarget, clientX, pointerType }: PointerEvent<HTMLElement>) => {
    const place = currentTarget.parentElement?.getBoundingClientRect();
    const isOver = place && clientX >= place.left && clientX < place.right;
    setIsNear(pointerType === "mouse" && isOver === true);
  };

  return (
    <div
      data-slot="event-calendar-week-event"
      data-starts-before={startsBefore ? "" : undefined}
      data-ends-after={endsAfter ? "" : undefined}
      data-raised={isNear && drag.status !== "dragging" ? "" : undefined}
      className={cn(
        "group/event @container/event grid w-full min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]",
        isCovered && [
          "transition-[width,margin] delay-100 duration-150 motion-reduce:duration-0",
          "has-[:focus-visible]:ms-(--glowyx-event-calendar-week-ms) has-[:focus-visible]:w-(--glowyx-event-calendar-week-w)",
          "data-raised:ms-(--glowyx-event-calendar-week-ms) data-raised:w-(--glowyx-event-calendar-week-w)",
        ],
      )}
      style={
        {
          "--glowyx-event-calendar-week-lines": Math.max(1, startsBefore ? lines : lines - 1),
          // The width of the whole column. The place has a gap of 1 px at each side.
          "--glowyx-event-calendar-week-ms": `calc((100% + 2px) * ${-column / span})`,
          "--glowyx-event-calendar-week-w": `calc((100% + 2px) * ${columns / span} - 2px)`,
        } as CSSProperties
      }
      {...(isCovered && {
        onPointerEnter: come,
        onPointerMove: come,
        onPointerLeave: () => setIsNear(false),
      })}
    >
      <WeekEvent
        week={week}
        event={event}
        layout={isLine ? "line" : "block"}
        // It began elsewhere, so that isn't the time at which it stands here.
        showTime={!startsBefore && !isLifted}
        edges={[
          ...(startsBefore || isLine ? [] : (["start"] as const)),
          ...(endsAfter ? [] : (["end"] as const)),
        ]}
        className={cn(
          "min-h-0",
          isLine
            ? "py-0 pointer-coarse:[&_[data-slot=event-calendar-week-handle]]:hidden [&_[data-slot=event-calendar-event-time]]:hidden @min-[9rem]/event:[&_[data-slot=event-calendar-event-time]]:inline"
            : "[&_[data-slot=event-calendar-event-time]]:max-w-full [&_[data-slot=event-calendar-event-time]]:truncate [&_[data-slot=event-calendar-event-title]]:line-clamp-(--glowyx-event-calendar-week-lines)",
          // "10:0…" says less than its place among the hours.
          !isLine &&
            calendar.settings.hourCycle === 12 &&
            "@max-[4.25rem]/event:[&_[data-slot=event-calendar-event-time]]:hidden",
          startsBefore && "rounded-t-none",
          endsAfter && "rounded-b-none",
        )}
      >
        {isLifted && (
          <bdi
            aria-hidden="true"
            data-slot="event-calendar-week-times"
            className="shrink-0 whitespace-nowrap tabular-nums"
          >
            {timesOf(event)}
          </bdi>
        )}
      </WeekEvent>
    </div>
  );
}

/** The way to events outside the hours, which have no room there side by side. */
function Outside({
  week: { words, dayName, widen },
  events,
  date,
  side,
}: {
  week: Week;
  events: readonly CalendarEvent[];
  date: PlainDate;
  side: "earlier" | "later";
}) {
  const text = words[side](events.length);
  return (
    <button
      type="button"
      data-slot="event-calendar-week-outside"
      onClick={() => widen(events, date)}
      className="flex min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center rounded-md px-1.5 text-start font-medium text-muted-foreground text-xs leading-4 hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <span data-slot="event-calendar-week-name" className="sr-only">
        {`${text}, ${dayName(date)}`}
      </span>
      <span aria-hidden="true" data-slot="event-calendar-week-count" className="truncate">
        {text}
      </span>
    </button>
  );
}

/** What stands in a column or in the row above it, drawn already. */
type Drawn = { id: string; node: ReactNode };

/** The hours of a day with its events. */
function DayColumn({ week, date }: { week: Week; date: PlainDate }) {
  const { calendar, drag, hours, onPointerDown } = week;
  const { timeZone } = calendar.settings;
  const { before, after, inside } = sortDay(drag.resting, date, timeZone, hours);
  const moved = sortDay(drag.lifted ? [drag.lifted] : [], date, timeZone, hours);

  const items: (TimeGridItem & Drawn)[] = [];
  const strip = (events: readonly CalendarEvent[], side: "earlier" | "later") => {
    const [event, another] = events;
    if (!event) return;
    // TimeGrid puts what is outside its hours into a strip above or below them.
    const place = { top: side === "earlier" ? hours.start - 1 : hours.end, height: 1 };
    const isLeft = drag.hasLeft(event) && event !== drag.lifted;
    items.push({
      ...place,
      id: another ? side : isLeft ? `${event.id}/from` : event.id,
      node: another ? (
        <Outside week={week} events={events} date={date} side={side} />
      ) : isLeft ? (
        origin
      ) : (
        <WeekEvent week={week} event={event} layout="line" className="min-h-0 py-0" />
      ),
    });
  };
  strip(before, "earlier");
  strip(moved.before, "earlier");
  for (const box of inside) {
    const isLeft = drag.hasLeft(box.event);
    const { top, height, column, columns, span } = box;
    items.push({
      ...{ top, height, column, columns, span },
      id: isLeft ? `${box.event.id}/from` : box.event.id,
      node: isLeft ? origin : <HourEvent week={week} box={box} />,
    });
  }
  for (const box of moved.inside) {
    const { event, top, height } = box;
    items.push({ id: event.id, top, height, node: <HourEvent week={week} box={box} /> });
  }
  strip(after, "later");
  strip(moved.after, "later");

  return (
    <TimeGridColumn columnId={date} items={items} onPointerDown={onPointerDown}>
      {({ node }) => node}
    </TimeGridColumn>
  );
}

/** The row for events that take whole days. */
function AllDay({
  week,
  max,
  onDayPress,
}: {
  week: Week;
  max: number;
  onDayPress: ((date: PlainDate, details: TimeGridPickDetails) => void) | undefined;
}) {
  const { calendar, drag, words, dates, dayName, onPointerDown } = week;
  const { timeZone } = calendar.settings;
  const barsOf = (events: readonly CalendarEvent[]) =>
    layoutWeekEvents(events, dates, timeZone, { longOnly: true });
  const draw = (bar: WeekEventBar): TimeGridBar & Drawn => {
    const { event, column, span, startsBefore, endsAfter } = bar;
    const isLeft = event !== drag.lifted && drag.hasLeft(event);
    return {
      ...{ column, span, id: isLeft ? `${event.id}/from` : event.id },
      node: isLeft ? (
        origin
      ) : (
        <WeekEvent
          week={week}
          event={event}
          layout="line"
          startsBefore={startsBefore}
          endsAfter={endsAfter}
          showTime={!startsBefore}
          along="days"
          edges={[
            ...(startsBefore ? [] : (["start"] as const)),
            ...(endsAfter ? [] : (["end"] as const)),
          ]}
          // The title stays in sight as long as a part of its bar does, where the days scroll sideways.
          className="overflow-clip [&_[data-slot=event-calendar-event-title]]:sticky [&_[data-slot=event-calendar-event-title]]:start-[calc(var(--glowyx-time-grid-gutter,3.5rem)+0.5rem)]"
        />
      ),
    };
  };

  const { lanes, hidden } = fitEventLanes(barsOf(drag.resting), Math.max(1, max));
  const rows = lanes.map((lane) => lane.map(draw));
  for (const [column, { length }] of hidden.entries()) {
    const date = dates[column];
    if (length === 0 || !date) continue;
    const text = words.more(length);
    const events = eventsOnDay(drag.events, date, timeZone);
    rows.at(-1)?.push({
      ...{ column, span: 1, id: `more/${date}` },
      node: (
        <EventCalendarMore
          date={date}
          text={text}
          label={`${text}, ${dayName(date)}`}
          events={events.filter((event) => eventSpan(event, timeZone).long)}
        />
      ),
    });
  }
  const moved = drag.lifted && barsOf([drag.lifted]).lanes[0]?.[0];
  if (moved) {
    const lane = laneOver(rows, moved);
    rows[lane] = [...(rows[lane] ?? []), draw(moved)];
  }

  return (
    <TimeGridAllDay lanes={rows} onDayPress={onDayPress} onPointerDown={onPointerDown}>
      {({ node }) => node}
    </TimeGridAllDay>
  );
}

// The tracks and the bands of TimeGrid, for what lies behind its columns.
const tracks =
  "grid grid-cols-[var(--glowyx-time-grid-gutter,3.5rem)_repeat(var(--glowyx-time-grid-columns),minmax(0,1fr))]";
const bands = "pt-[var(--glowyx-time-grid-early,0px)] pb-[var(--glowyx-time-grid-late,0px)]";
const heights = { compact: 32, default: 48, roomy: 72 };

/** What a day has behind its events: the times to draw, and the names of those that take all of it. */
interface Ground {
  spans: { key: string; from: number; to: number; label: string | undefined; tone: Tone }[];
  wholeDay: string[];
  /** All of it in words. */
  names: string[];
}

/**
 * The days of an EventCalendar against the hours, with the events that take whole days in a row above
 * them. Events can be moved, stretched and drawn when the calendar has the functions for it.
 */
export const EventCalendarWeek = forwardRef<HTMLDivElement, EventCalendarWeekProps>(
  function EventCalendarWeek(
    {
      days = 7,
      startHour = 0,
      endHour = 24,
      hourHeight = "default",
      slotMinutes = 30,
      snapMinutes,
      scrollTo,
      businessHours,
      secondTimeZone,
      background = [],
      maxAllDay = 3,
      labels,
      className,
      style,
      ...props
    },
    forwardedRef,
  ) {
    const { date, settings } = useEventCalendar();
    const { dates, span } = date
      ? shownDays(days, date, settings)
      : { dates: [] as PlainDate[], span: { unit: "week" } as const };
    const calendar = useEventCalendar(span);
    const { timeZone: zone, locale, hourCycle } = settings;

    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const drag = useEventCalendarDrag(calendar, root, snapMinutes);
    const heads = useRovingFocus();
    const hydrated = useHydrated();

    // ---- The words.

    const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    const words: EventCalendarWeekLabels = { ...english, ...Object.fromEntries(given) };
    const dayName = (day: PlainDate) =>
      formatDate(day, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
    const timeOf = (minute: number) =>
      formatTimeOfDay(minutesToTime(minute), { locale, hourCycle });
    const timesOf = (event: CalendarEvent) => {
      const { startMinute, endMinute } = eventSpan(event, zone);
      if (hourCycle === 24 || endMinute === DAY || endMinute < startMinute) {
        return words.range(timeOf(startMinute), timeOf(endMinute));
      }
      // "9:00–10:30 AM": a clock to 12 says the half of the day once when both ends are in it.
      const [start = "", end = ""] = [startMinute, endMinute].map(
        (minute) => `1970-01-01T${minutesToTime(minute)}`,
      );
      const parts = { hour: "numeric", minute: "2-digit" } as const;
      return formatDateRange({ start, end }, { locale, hourCycle, parts });
    };

    // ---- The hours, which open for events outside them until other days are shown.

    const px = typeof hourHeight === "number" ? hourHeight : heights[hourHeight];
    const key = [...dates, startHour, endHour].join();
    const [wider, setWider] = useState({ key: "", start: startHour, end: endHour });
    const shown = wider.key === key ? wider : { start: startHour, end: endHour };
    const hours: Hours = { ...gridSpan(shown.start, shown.end), px };
    const wanted = useRef<{ id: string; date: PlainDate } | null>(null);
    useIsomorphicLayoutEffect(() => {
      const { id, date } = wanted.current ?? {};
      wanted.current = null;
      if (!id) return;
      const column = `[data-slot=time-grid-column][data-column-id="${date}"]`;
      const all = root.current?.querySelectorAll<HTMLElement>(`${column} [data-event-id]`) ?? [];
      [...all].find(({ dataset }) => dataset.eventId === id)?.focus();
    });

    // ---- A narrow grid begins with the day the calendar is about.

    const index = date ? dates.indexOf(date) : 0;
    const first = useRef({ isLaidOut: false, index: -1 });
    const scrollToDate = () => {
      const now = first.current;
      if (!now.isLaidOut || now.index === index) return;
      now.index = index;
      const box = root.current?.querySelector("[data-slot=time-grid-scroll]");
      const all = box?.querySelectorAll<HTMLElement>("[data-slot=time-grid-column]");
      const [one, other] = [all?.[0], all?.[index]];
      if (box && one && other) box.scrollLeft = other.offsetLeft - one.offsetLeft;
    };
    // Only when another column is meant, and not after somebody has scrolled.
    useIsomorphicLayoutEffect(scrollToDate, [index]);

    if (!date) {
      // About as high as it will be, once the day is known.
      const height = `calc(${((hours.end - hours.start) / 60) * (px / 16) + 6.5}rem)`;
      return (
        <div
          ref={ref}
          data-slot="event-calendar-week"
          className={className}
          style={{ minHeight: `min(40rem, 85dvh, ${height})`, ...style }}
          {...props}
        />
      );
    }

    // ---- Zones. The second one has the hours of the first day.

    const second =
      secondTimeZone && !isSameTimeZone(secondTimeZone, zone) ? secondTimeZone : undefined;
    const isForeign = hydrated && !isSameTimeZone(zone, localTimeZone());
    const [firstDay = date] = dates;
    const noonOf = (day: PlainDate) => toInstant(`${day}T12:00`, zone);
    const zoneText = (id: TimeZoneId, style: "offset" | "generic") =>
      timeZoneLabel(noonOf(firstDay), id, locale, style);
    const apart = (day: PlainDate) =>
      second ? timeZoneOffset(noonOf(day), second) - timeZoneOffset(noonOf(day), zone) : 0;
    const isUneven = dates.some((day) => apart(day) !== apart(firstDay));
    const hourText = (wall: string) =>
      hourCycle === 12 && wall.endsWith(":00")
        ? formatDate(wall, { locale, hourCycle, parts: { hour: "numeric" } })
        : formatTimeOfDay(wall, { locale, hourCycle });
    const renderHour = (minutes: number) => {
      const here = `${firstDay}T${minutesToTime(minutes)}`;
      const instant = toInstant(here, zone);
      const there = toWallTime(instant, second ?? zone);
      const by = daysBetween(firstDay, there.slice(0, 10));
      // An hour that the clocks leave out has no counterpart.
      const isReal = toWallTime(instant, zone) === here;
      return (
        <span data-slot="event-calendar-week-zones" className="grid grid-cols-2 gap-1">
          <span data-slot="event-calendar-week-there" className="relative whitespace-nowrap">
            {isReal && <bdi>{hourText(there)}</bdi>}
            {isReal && by !== 0 && (
              // Beside the hour, so that all hours stand below each other.
              <span
                data-slot="event-calendar-week-shift"
                className="-top-1 absolute start-full text-[0.625rem]"
              >
                <bdi>{by > 0 ? `+${by}` : `−${-by}`}</bdi>
              </span>
            )}
          </span>
          <span data-slot="event-calendar-week-here" className="whitespace-nowrap text-foreground">
            <bdi>{hourText(here)}</bdi>
          </span>
        </span>
      );
    };

    // ---- What lies behind the events.

    const percent = (minute: number) =>
      (100 * (Math.min(Math.max(minute, hours.start), hours.end) - hours.start)) /
      (hours.end - hours.start);
    const marks = background.map(({ start, end }, i) => ({ id: `${i}`, title: "", start, end }));
    const groundOf = (day: PlainDate): Ground => {
      const ground: Ground = { spans: [], wholeDay: [], names: [] };
      for (const mark of eventsOnDay(marks, day, zone)) {
        const { label, tone = "default" } = background[Number(mark.id)] ?? {};
        const { from, to } = minutesOn(mark, day, zone);
        const isWhole = from === 0 && to === DAY;
        ground.spans.push({ key: mark.id, from, to, label: isWhole ? undefined : label, tone });
        if (!label) continue;
        if (isWhole) ground.wholeDay.push(label);
        const times = settings.labels.range(timeOf(from), timeOf(to));
        ground.names.push(isWhole ? label : `${label}, ${times}`);
      }
      return ground;
    };
    const grounds = new Map(dates.map((day) => [day, groundOf(day)]));

    // ---- Presses.

    const { onCreate } = calendar.dragOptions;
    const slotOf = (day: PlainDate): EventSlot => ({
      ...{ date: day, startMinute: hours.start, endMinute: hours.end },
    });
    /** Both rows hear of presses in the list of "3 more" too, which stands elsewhere on the page. */
    const isInside = (row: Element, { target }: { target: EventTarget | null }) =>
      row.contains(target as Node | null);
    const draw = drag.getSlotProps(slotOf(firstDay)).onPointerDown;
    const slotMark = (slot: EventSlot) => ({
      "data-event-slot": drag.getSlotProps(slot)["data-event-slot"],
    });
    const length = slotLength(slotMinutes, px);
    const onSlotPress = (day: PlainDate, minute: number, { event }: TimeGridPickDetails) => {
      const endMinute = Math.min(hours.end, minute + length);
      if (event.type === "keydown") drag.startCreate(slotOf(day), minute);
      else drag.press({ date: day, startMinute: minute, endMinute }, event);
    };
    const onDayPress = (day: PlainDate, { event, element }: TimeGridPickDetails) => {
      const slot = { date: day, allDay: true };
      if (event.type === "keydown") drag.startCreate(slot);
      else if (isInside(element, event)) drag.press(slot, event);
    };

    const week: Week = {
      ...{ calendar, drag, words, dates, hours, dayName, timesOf },
      onPointerDown:
        draw &&
        ((down) => {
          if (isInside(down.currentTarget, down)) draw(down);
        }),
      widen: (events, day) => {
        const all = events.map((event) => minutesOn(event, day, zone));
        setWider({
          key,
          start: Math.min(shown.start, ...all.map(({ from }) => Math.floor(from / 60))),
          end: Math.max(shown.end, ...all.map(({ to }) => Math.ceil(to / 60))),
        });
        wanted.current = { id: events[0]?.id ?? "", date: day };
      },
    };

    const canOpen = calendar.view !== "day" && calendar.views.some(({ value }) => value === "day");
    const renderHead = (day: PlainDate) => {
      const isToday = day === calendar.today;
      const { wholeDay, names } = grounds.get(day) ?? { wholeDay: [], names: [] };
      const name = isToday ? words.today(dayName(day)) : dayName(day);
      const inside = (
        <>
          <span data-slot="event-calendar-week-name" className="sr-only">
            {[name, ...names].join(", ")}
          </span>
          <span
            aria-hidden="true"
            data-slot="event-calendar-week-weekday"
            className={cn(
              "max-w-full truncate text-muted-foreground text-xs",
              isToday && "font-medium text-primary",
            )}
          >
            {formatDate(day, { locale, parts: { weekday: "short" } })}
          </span>
          <span
            aria-hidden="true"
            data-slot="event-calendar-week-day"
            className={cn(
              "grid h-8 min-w-8 place-items-center rounded-full px-1 font-medium text-lg tabular-nums leading-none",
              isToday &&
                "bg-primary text-primary-foreground forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
            )}
          >
            {formatDate(day, { locale, parts: { day: "numeric" } })}
          </span>
        </>
      );
      const look = "flex min-w-0 max-w-full flex-col items-center gap-0.5 rounded-lg px-1.5";
      return (
        <>
          {canOpen ? (
            <button
              type="button"
              data-slot="event-calendar-week-open"
              onClick={() => calendar.openDay(day)}
              className={cn(
                look,
                "cursor-(--glowyx-cursor-action,pointer) pb-0.5 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              )}
              {...heads.itemProps(day)}
            >
              {inside}
            </button>
          ) : (
            <div data-slot="event-calendar-week-head" className={look}>
              {inside}
            </div>
          )}
          {wholeDay.length > 0 && (
            <span
              aria-hidden="true"
              data-slot="event-calendar-week-label"
              className="line-clamp-2 wrap-anywhere text-[0.6875rem] text-muted-foreground leading-tight"
            >
              {wholeDay.join(", ")}
            </span>
          )}
        </>
      );
    };

    return (
      <div
        ref={ref}
        data-slot="event-calendar-week"
        className={cn(
          "flex max-h-[min(40rem,85dvh)] min-w-0 flex-col",
          // What is in the hand or has the focus lies over its neighbours.
          "[&_[data-slot=time-grid-item]:has([data-raised],:focus-visible,[data-dragging])]:z-[3]",
          // An event stands inside its slot, which would show the pointer as if it were on both.
          "[&_[data-slot=time-grid-slot]:has([data-slot=time-grid-item]:hover)]:bg-transparent",
          // TimeGrid marks the slot under a press, also when an event is drawn from there.
          drag.lifted && "[&_[data-slot=time-grid-mark]]:hidden",
          className,
        )}
        style={style}
        {...mergeProps<"div">(drag.rootProps, props)}
      >
        <TimeGrid
          aria-label={
            second || isForeign
              ? words.zone(
                  calendar.title,
                  zoneText(zone, "generic"),
                  second && zoneText(second, "generic"),
                )
              : calendar.title
          }
          columns={dates.map((day) => ({ id: day, date: day }))}
          startHour={shown.start}
          endHour={shown.end}
          hourHeight={px}
          slotMinutes={slotMinutes}
          scrollTo={scrollTo}
          businessHours={businessHours}
          timeZone={zone}
          now={settings.now}
          locale={locale}
          hourCycle={hourCycle}
          labels={words}
          onSlotPress={onCreate && onSlotPress}
          renderHour={second ? renderHour : undefined}
          onVisibleColumnsChange={() => {
            if (first.current.isLaidOut) return;
            first.current.isLaidOut = true;
            scrollToDate();
          }}
          className="max-h-none min-h-0 flex-1 rounded-none rounded-b-xl border-0 bg-transparent [&_:is([data-slot=time-grid-corner],[data-slot=time-grid-hours],[data-slot=time-grid-all-day-label])]:bg-card"
          style={second ? ({ "--glowyx-time-grid-gutter": "7rem" } as CSSProperties) : undefined}
        >
          <TimeGridHeader
            // The numbers stand in one line, also beside a day with a name below its own.
            className="bg-card [&_[data-slot=time-grid-head]]:justify-start"
            corner={
              second ? (
                <span
                  data-slot="event-calendar-week-offsets"
                  className="grid w-full grid-cols-2 gap-1 text-end"
                >
                  <span>{zoneText(second, "offset")}</span>
                  <span data-slot="event-calendar-week-offset" className="text-foreground">
                    {zoneText(zone, "offset")}
                  </span>
                </span>
              ) : (
                isForeign && zoneText(zone, "offset")
              )
            }
            renderColumn={({ id }) => renderHead(id)}
            {...heads.rootProps}
          >
            <AllDay week={week} max={maxAllDay} onDayPress={onCreate && onDayPress} />
            {/* Where an event is let go to become one of whole days: the row, and the heads above it. */}
            <div
              aria-hidden="true"
              data-slot="event-calendar-week-days"
              className={cn("absolute inset-0 -z-1", tracks)}
            >
              {dates.map((day, i) => (
                <div
                  key={day}
                  data-slot="event-calendar-week-day-slot"
                  style={{ gridColumn: i + 2 }}
                  {...slotMark({ date: day, allDay: true })}
                />
              ))}
            </div>
          </TimeGridHeader>
          {dates.map((day, i) => (
            <div
              key={day}
              aria-hidden="true"
              data-slot="event-calendar-week-ground"
              className={cn("row-start-2 flex min-w-0 flex-col", bands)}
              style={{ gridColumn: i + 2 }}
            >
              {/* As high as the hours alone, so that a place in it is a time. */}
              <div
                data-slot="event-calendar-week-hours"
                className="relative flex-1 overflow-hidden"
                {...slotMark(slotOf(day))}
              >
                {grounds.get(day)?.spans.map(({ key, from, to, label, tone }) => (
                  <div
                    key={key}
                    data-slot="event-calendar-week-background"
                    className={cn(
                      "pointer-events-none absolute inset-x-0 overflow-hidden bg-(--glowyx-tone)/10 px-1.5 py-1 text-[0.6875rem] text-muted-foreground leading-tight [print-color-adjust:exact] forced-colors:border forced-colors:border-dashed",
                      toneRing[tone],
                    )}
                    style={{ top: `${percent(from)}%`, height: `${percent(to) - percent(from)}%` }}
                  >
                    {label}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {dates.map((day) => (
            <DayColumn key={day} week={week} date={day} />
          ))}
          <TimeGridNow />
        </TimeGrid>
        {second && isUneven && (
          <p
            data-slot="event-calendar-week-note"
            className="m-0 border-border border-t px-4 py-2 text-muted-foreground text-xs"
          >
            {words.zoneDay(zoneText(second, "generic"), dayName(firstDay))}
          </p>
        )}
        {drag.region}
      </div>
    );
  },
);

export type EventCalendarDayOwnProps = Omit<EventCalendarWeekOwnProps, "days">;

export type EventCalendarDayProps = EventCalendarDayOwnProps &
  Omit<EventCalendarWeekProps, keyof EventCalendarWeekOwnProps>;

/** One day of an EventCalendar against the hours: EventCalendarWeek with `days={1}`. */
export const EventCalendarDay = forwardRef<HTMLDivElement, EventCalendarDayProps>(
  function EventCalendarDay(props, ref) {
    return <EventCalendarWeek ref={ref} {...props} days={1} />;
  },
);
