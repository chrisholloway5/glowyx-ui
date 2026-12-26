// biome-ignore-all lint/a11y/useSemanticElements: an event lies over many cells, which it can't in a table
// biome-ignore-all lint/a11y/useFocusableInteractive: the days have their tabindex, and rows and heads need none
"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import {
  laneOver,
  type UseEventCalendarDragReturn,
  useEventCalendarDrag,
} from "../../hooks/use-event-calendar-drag.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useResizeObserver } from "../../hooks/use-resize-observer.js";
import { formatDate, formatTimeOfDay } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  daysBetween,
  minutesToTime,
  monthOf,
  monthRows,
  type PlainDate,
  startOfWeek,
  type Weekday,
  weekOf,
} from "../../lib/date-utils.js";
import {
  type CalendarEvent,
  eventSpan,
  eventsOnDay,
  fitEventLanes,
  layoutWeekEvents,
  type WeekEventBar,
} from "../../lib/event-layout.js";
import { matchesHotkey } from "../../lib/hotkey.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import {
  type EventCalendarSpan,
  type EventCalendarTone,
  type UseEventCalendarReturn,
  useEventCalendar,
} from "./event-calendar.js";
import {
  EventCalendarMore,
  EventCalendarOrigin,
  EventCalendarPiece,
} from "./event-calendar-parts.js";

/** All words that the month writes, besides those of the calendar around it. */
export interface EventCalendarMonthLabels {
  /** How many events a day has, which its name says after the date. "3 events". */
  events: (count: number) => string;
  /** "Tuesday 22 December, today". */
  today: (day: string) => string;
  /** The events of a day there is no room for. "3 more". */
  more: (count: number) => string;
  /** Where in a long event a day is. "day 2 of 4". */
  dayOf: (day: number, days: number) => string;
  /** What describes the grid to a screen reader. */
  hint: (canCreate: boolean) => string;
  /** The list of a day without events. "Nothing planned". */
  empty: string;
  /** Names the button beside that list. "New event, Thursday 24 December". */
  create: (day: string) => string;
}

const english: EventCalendarMonthLabels = {
  events: (count) => (count === 0 ? "no events" : count === 1 ? "1 event" : `${count} events`),
  today: (day) => `${day}, today`,
  more: (count) => `${count} more`,
  dayOf: (day, days) => `day ${day} of ${days}`,
  hint: (canCreate) =>
    `Enter goes to the events of a day, Escape comes back.${canCreate ? " C makes a new event." : ""}`,
  empty: "Nothing planned",
  create: (day) => `New event, ${day}`,
};

export interface EventCalendarDayPressDetails {
  /** The button of the day, for what you open to stand beside. */
  element: HTMLElement;
  event: Event;
}

export interface EventCalendarMonthOwnProps {
  /**
   * `"auto"` is the four to six weeks that a month has, and 6 always six. 1 to 5 begin with the week of
   * the day, for a view that rolls on. Default `"auto"`.
   */
  weeks?: "auto" | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /**
   * How many rows a day has, with the count of the rest in the last one. `"auto"` is as many as there is
   * room for. Default `"auto"`.
   */
  maxLanes?: "auto" | number | undefined;
  /** Shows the days off too. Default `true`. */
  weekends?: boolean | undefined;
  /** Puts the number of each week before it. Default `false`. */
  showWeekNumbers?: boolean | undefined;
  /**
   * `"comfortable"` has the events in their days. `"compact"` has dots there, and the events of the
   * chosen day in a list below. `"auto"` is compact where the calendar is narrow. Default `"auto"`.
   */
  density?: "auto" | "comfortable" | "compact" | undefined;
  /** What a press on the number of a day does. Default: it opens the view of one day, if there is one. */
  onDayPress?: ((date: PlainDate, details: EventCalendarDayPressDetails) => void) | undefined;
  /** Draws what is behind "3 more", in place of the list of the day's events. */
  renderMore?: ((date: PlainDate, events: readonly CalendarEvent[]) => ReactNode) | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof EventCalendarMonthLabels]?: EventCalendarMonthLabels[Name] | undefined }
    | undefined;
}

export type EventCalendarMonthProps = EventCalendarMonthOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof EventCalendarMonthOwnProps | "children">;

const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;
const weekFrom = (first: PlainDate) => Array.from({ length: 7 }, (_, day) => addDays(first, day));

/** The weeks that are shown, and what the calendar has to know of them. */
function shownWeeks(
  weeks: NonNullable<EventCalendarMonthOwnProps["weeks"]>,
  weekends: boolean,
  date: PlainDate,
  { weekStartsOn, weekend }: UseEventCalendarReturn["settings"],
): { rows: PlainDate[][]; span: EventCalendarSpan } {
  const rolls = weeks !== "auto" && weeks < 6;
  const count = rolls ? Math.max(1, Math.trunc(weeks) || 1) : 6;
  let rows = rolls ? [] : monthRows(monthOf(date), weekStartsOn);
  const first = rows[0]?.[0] ?? startOfWeek(date, weekStartsOn);
  while (weeks !== "auto" && rows.length < count) {
    rows.push(weekFrom(addDays(first, rows.length * 7)));
  }
  const isFree = (day: PlainDate) => weekend.includes(weekdayOf(day));
  const isCut = !weekends && !(rows[0] ?? []).every(isFree);
  if (isCut) rows = rows.map((row) => row.filter((day) => !isFree(day)));
  if (isCut && weeks === "auto") {
    rows = rows.filter((row) => row.some((day) => monthOf(day) === monthOf(date)));
  }
  const range = { start: rows[0]?.[0] ?? date, end: rows.at(-1)?.at(-1) ?? date };
  const span = rolls ? ({ unit: "week", count } as const) : ({ unit: "month" } as const);
  // The calendar counts these days itself, unless there are more or fewer.
  return { rows, span: isCut || weeks === 6 ? { ...span, range } : span };
}

/** One of some hours is an event of the day it begins on, also when it ends in the night. */
const eventsOf = <Event extends CalendarEvent>(
  events: readonly Event[],
  day: PlainDate,
  zone: string,
) =>
  eventsOnDay(events, day, zone).filter((event) => {
    const { long, startDate } = eventSpan(event, zone);
    return long || startDate === day;
  });

/** The gap between two rows of events in px. A row is 1.5rem high. */
const GAP = 2;
/** So many rem wide, it has room for events in its days. The container queries say it too. */
const WIDE = 40;

/** What the parts of the month share. */
interface Month {
  calendar: UseEventCalendarReturn;
  drag: UseEventCalendarDragReturn<unknown>;
  words: EventCalendarMonthLabels;
  /** `null` until the width is known, when a container query chooses. */
  isCompact: boolean | null;
  /** How many rows of events a day has, and for how many it always has the height. */
  max: number;
  least: number;
  /** The month that is shown. `null` when it is some weeks. */
  own: string | null;
  /** The one day that Tab comes to. In the compact form its events stand below. */
  active: PlainDate;
  /** The whole name of a day. */
  dayName: (date: PlainDate) => string;
  choose: (date: PlainDate) => void;
  /** Opens a day. Not there when nothing would open. */
  open: ((date: PlainDate, press: MouseEvent<HTMLElement>) => void) | undefined;
  renderMore: EventCalendarMonthOwnProps["renderMore"];
}

const dots: Record<EventCalendarTone, string> = {
  ...toneRing,
  "chart-1": "[--glowyx-tone:--theme(--color-chart-1)]",
  "chart-2": "[--glowyx-tone:--theme(--color-chart-2)]",
  "chart-3": "[--glowyx-tone:--theme(--color-chart-3)]",
  "chart-4": "[--glowyx-tone:--theme(--color-chart-4)]",
  "chart-5": "[--glowyx-tone:--theme(--color-chart-5)]",
};

const ring =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";
const todayClasses =
  "bg-(--glowyx-event-calendar-today-fill,--theme(--color-primary)) text-primary-foreground forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]";

type Bar = Pick<WeekEventBar, "column" | "span"> &
  Partial<Pick<WeekEventBar, "startsBefore" | "endsAfter">> & {
    id: string;
    lifted?: boolean | undefined;
    node: ReactNode;
  };

/** What stands in a row of a week. It is in the cell of its first day, and lies over the others. */
function Item({ bar, lane }: { bar: Bar; lane: number }) {
  const { column, span, startsBefore, endsAfter, lifted, node } = bar;
  const gaps = (startsBefore ? 0 : 2) + (endsAfter ? 0 : 2);
  return (
    <div
      data-slot="event-calendar-month-item"
      data-lane={lane}
      data-first={column}
      data-last={column + span - 1}
      data-starts-before={startsBefore ? "" : undefined}
      data-ends-after={endsAfter ? "" : undefined}
      className={cn(
        "group/event @container/event absolute h-6 has-[:focus-visible]:z-[3]",
        startsBefore ? "start-0" : "start-0.5",
        lifted ? "z-[2]" : "z-[1]",
      )}
      style={{
        top: `calc(${lane} * (1.5rem + ${GAP}px))`,
        // With the lines between the days, which are in no day's width.
        width: `calc(${span * 100}% + ${span - 1 - gaps}px)`,
      }}
    >
      {node}
    </div>
  );
}

/** A week with its events. */
function Week({ month, days }: { month: Month; days: readonly PlainDate[] }) {
  const { calendar, drag, words, isCompact, max, dayName, renderMore } = month;
  const { timeZone, hourCycle } = calendar.settings;

  const draw = (bar: WeekEventBar): Bar => {
    const { event, startsBefore, endsAfter } = bar;
    const lifted = event === drag.lifted;
    const isLeft = !lifted && drag.hasLeft(event);
    const { long } = eventSpan(event, timeZone);
    return {
      ...bar,
      lifted,
      id: isLeft ? `${event.id}/from` : event.id,
      node: isLeft ? (
        <EventCalendarOrigin />
      ) : (
        <EventCalendarPiece
          drag={drag}
          event={event}
          tabIndex={-1}
          layout={long ? "line" : "dot"}
          startsBefore={startsBefore}
          endsAfter={endsAfter}
          // It began elsewhere, so that isn't the time at which it stands here.
          showTime={!startsBefore}
          along="days"
          edges={
            long
              ? [
                  ...(startsBefore ? [] : (["start"] as const)),
                  ...(endsAfter ? [] : (["end"] as const)),
                ]
              : undefined
          }
          className={cn(
            // Where both don't fit, the title says more.
            hourCycle === 12
              ? "@max-[9.5rem]/event:[&_[data-slot=event-calendar-event-time]]:hidden"
              : "@max-[8rem]/event:[&_[data-slot=event-calendar-event-time]]:hidden",
            // An arrow to the next week.
            endsAfter &&
              "pe-5 after:absolute after:end-2 after:top-1/2 after:size-1.5 after:-translate-y-1/2 after:rotate-45 after:border-current after:border-e-[1.5px] after:border-t-[1.5px] rtl:after:-rotate-45",
          )}
        />
      ),
    };
  };

  const layout = layoutWeekEvents(drag.resting, days, timeZone);
  const { lanes, hidden } = fitEventLanes(layout, max);
  const inWeek = layout.lanes.flat().map(({ event }) => event);
  const rows: Bar[][] = Array.from({ length: max }, (_, lane) => (lanes[lane] ?? []).map(draw));
  for (const [column, { length }] of hidden.entries()) {
    const date = days[column];
    if (length === 0 || !date) continue;
    const text = words.more(length);
    const events = eventsOf(inWeek, date, timeZone);
    rows.at(-1)?.push({
      ...{ column, span: 1, id: `more/${date}` },
      node: (
        <EventCalendarMore
          date={date}
          text={text}
          label={`${text}, ${dayName(date)}`}
          events={events}
          tabIndex={-1}
        >
          {renderMore?.(date, events)}
        </EventCalendarMore>
      ),
    });
  }
  const [moved] = drag.lifted
    ? (layoutWeekEvents([drag.lifted], days, timeZone).lanes[0] ?? [])
    : [];
  if (moved) rows[laneOver(rows, moved)]?.push(draw(moved));

  return days.map((date, column) => (
    <Day
      key={date}
      month={month}
      date={date}
      column={column}
      events={eventsOf(inWeek, date, timeZone)}
    >
      {isCompact !== true &&
        rows.flatMap((row, lane) =>
          row
            .filter((bar) => bar.column === column)
            .map((bar) => <Item key={bar.id} bar={bar} lane={lane} />),
        )}
    </Day>
  ));
}

function Day({
  month,
  date,
  column,
  events,
  children,
}: {
  month: Month;
  date: PlainDate;
  column: number;
  events: readonly CalendarEvent[];
  /** The events that begin on this day of the week. */
  children: ReactNode;
}) {
  const { calendar, drag, words, isCompact, least, own, active, dayName, choose, open } = month;
  const { locale, timeZone } = calendar.settings;
  const { dragOptions, today } = calendar;
  const digits = new Intl.NumberFormat(locale);
  const isToday = date === today;
  const isOutside = own !== null && monthOf(date) !== own;
  const name = dayName(date);
  const slot = drag.getSlotProps({ date });

  /** Where the event would come to that is taken from the list below. */
  const span = isCompact && drag.lifted ? eventSpan(drag.lifted, timeZone) : null;
  const isTarget =
    span !== null && span.startDate <= date && date <= (span.long ? span.endDate : span.startDate);

  /** Not from an event, a button or the list behind a count, which stands elsewhere on the page. */
  const isEmptyPlace = ({ currentTarget, target }: { currentTarget: Element; target: unknown }) =>
    currentTarget.contains(target as Node) &&
    !(target as Element).closest("button,[data-event-id]");

  // Not as an aria-label: what else is in the day is part of its name, for those who speak to the page.
  const label = (
    <span data-slot="event-calendar-month-name" className="sr-only" suppressHydrationWarning>
      {`${isToday ? words.today(name) : name}, ${words.events(events.length)}`}
    </span>
  );
  // The first of a month is written with its name, where another month begins.
  const isFirst = date.endsWith("-01") && (isOutside || own === null);
  const number = (
    <span
      aria-hidden="true"
      data-slot="event-calendar-month-number"
      className={cn(
        "grid h-6 min-w-6 place-items-center whitespace-nowrap rounded-full px-1.5 font-medium text-xs tabular-nums leading-none",
        isToday ? todayClasses : isOutside && "text-muted-foreground",
      )}
      suppressHydrationWarning
    >
      {isFirst && !isCompact
        ? formatDate(date, { locale, parts: { day: "numeric", month: "short" } })
        : digits.format(Number(date.slice(8)))}
    </span>
  );

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the grid hears the keys for all of its days
    <div
      role="gridcell"
      aria-current={isToday ? "date" : undefined}
      aria-selected={isCompact ? date === active : undefined}
      tabIndex={date === active ? 0 : -1}
      data-slot="event-calendar-month-day"
      data-date={date}
      data-column={column}
      data-outside={isOutside ? "" : undefined}
      data-target={isTarget ? "" : undefined}
      data-refused={isTarget && drag.refused ? "" : undefined}
      {...slot}
      onPointerDown={
        slot.onPointerDown &&
        ((down: PointerEvent<HTMLElement>) => {
          if (isEmptyPlace(down)) slot.onPointerDown?.(down);
        })
      }
      onClick={(press) => {
        if (!isEmptyPlace(press)) return;
        if (isCompact) choose(date);
        else drag.press({ date }, press.nativeEvent);
      }}
      className={cn(
        "relative flex min-w-0 flex-col border-border border-s first-of-type:border-s-transparent data-outside:bg-muted/50",
        // Over the events, which would cover a ring of the day itself.
        "after:pointer-events-none after:absolute after:inset-0 after:z-[3] focus-visible:outline-hidden focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring focus-visible:after:ring-inset",
        isCompact
          ? "min-h-13 cursor-(--glowyx-cursor-action,pointer) items-center gap-1 pt-1.5 hover:bg-muted"
          : dragOptions.onCreate &&
              "hover:not-has-[:is([data-slot=event-calendar-month-item],button):hover]:bg-muted/50",
        isCompact === null && "@max-[40rem]/event-calendar-month:min-h-13",
        isCompact && [
          "aria-selected:bg-primary/12",
          "data-target:outline-2 data-target:outline-primary data-target:-outline-offset-2 data-refused:outline-dashed data-refused:outline-destructive",
          "forced-colors:aria-selected:outline-2 forced-colors:aria-selected:outline-[Highlight] forced-colors:aria-selected:-outline-offset-2",
        ],
      )}
    >
      {isCompact ? (
        <>
          {label}
          {number}
        </>
      ) : (
        <div
          data-slot="event-calendar-month-head"
          data-lane={-1}
          data-first={column}
          data-last={column}
          className="flex h-8 shrink-0 items-center px-1"
        >
          {open ? (
            <button
              type="button"
              tabIndex={-1}
              data-slot="event-calendar-month-open"
              onClick={(press) => open(date, press)}
              className={cn(
                "relative cursor-(--glowyx-cursor-action,pointer) rounded-full",
                !isToday && "hover:bg-muted",
                ring,
              )}
            >
              {label}
              {number}
            </button>
          ) : (
            <>
              {label}
              {number}
            </>
          )}
        </div>
      )}
      {isCompact !== false && (
        <span
          aria-hidden="true"
          data-slot="event-calendar-month-dots"
          className={cn(
            "flex h-1.5 justify-center gap-0.5",
            isCompact === null && "@min-[40rem]/event-calendar-month:hidden",
          )}
        >
          {events.slice(0, 3).map((event) => (
            <span
              key={event.id}
              data-slot="event-calendar-month-dot"
              className={cn(
                "size-1.5 rounded-full bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
                dots[calendar.toneOf(event)],
              )}
            />
          ))}
        </span>
      )}
      {isCompact !== true && (
        <>
          {events.map((event) => {
            const { startDate, endDate, long } = eventSpan(event, timeZone);
            // Its bar is in the cell of its first day, and who reads this one passes it by.
            if (!long || startDate === date) return null;
            const days = daysBetween(startDate, endDate) + 1;
            return (
              <span key={event.id} data-slot="event-calendar-month-part" className="sr-only">
                {`${event.title}, ${words.dayOf(daysBetween(startDate, date) + 1, days)}`}
              </span>
            );
          })}
          <div
            data-slot="event-calendar-month-lanes"
            className={cn(
              "relative flex-1",
              isCompact === null && "@max-[40rem]/event-calendar-month:hidden",
            )}
            style={{ minHeight: `calc(${least} * (1.5rem + ${GAP}px))` }}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}

/** The events of the chosen day, below the days of the compact form. */
function DayList({
  month,
  hint,
  box,
  onKeyDown,
}: {
  month: Month;
  hint: string;
  box: { current: HTMLDivElement | null };
  onKeyDown: (key: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const { calendar, drag, words, isCompact, active, dayName, open } = month;
  const { settings, dragOptions, headingLevel, labels } = calendar;
  const { locale, timeZone, hourCycle } = settings;
  const id = useId();
  const name = dayName(active);
  const Heading = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const timeOf = (minute: number) => formatTimeOfDay(minutesToTime(minute), { locale, hourCycle });

  // One that is on its way stays here, where the focus and the finger are. The day it would come to is
  // marked above.
  const isNew = drag.lifted && !drag.preview?.from;
  const all = isNew && drag.lifted ? [...drag.resting, drag.lifted] : drag.resting;
  const events = eventsOf(all, active, timeZone);

  const whenOf = (event: CalendarEvent) => {
    const { allDay, long, startDate, endDate, startMinute, endMinute } = eventSpan(event, timeZone);
    if (startDate !== endDate && long) {
      return [words.dayOf(daysBetween(startDate, active) + 1, daysBetween(startDate, endDate) + 1)];
    }
    if (allDay) return [labels.allDay];
    return startMinute === endMinute && startDate === endDate
      ? [timeOf(startMinute)]
      : [timeOf(startMinute), timeOf(endMinute)];
  };

  return (
    <div
      ref={box}
      role="group"
      aria-labelledby={id}
      aria-describedby={hint}
      // Where Enter on its day goes when nothing in it can be pressed.
      tabIndex={-1}
      data-slot="event-calendar-month-list"
      // The place of its day too: what is dragged from here comes from there.
      data-event-slot={drag.getSlotProps({ date: active })["data-event-slot"]}
      onKeyDown={onKeyDown}
      className={cn(
        "relative flex flex-col gap-2 rounded-b-xl border-border border-t p-3",
        ring,
        "focus-visible:ring-inset",
        isCompact === null && "@min-[40rem]/event-calendar-month:hidden",
      )}
    >
      <div
        data-slot="event-calendar-month-list-head"
        className="flex min-h-9 items-center justify-between gap-2"
      >
        <Heading
          id={id}
          data-slot="event-calendar-month-list-title"
          className="wrap-anywhere m-0 min-w-0 font-medium text-sm"
          suppressHydrationWarning
        >
          {open ? (
            <button
              type="button"
              data-slot="event-calendar-month-open"
              onClick={(press) => open(active, press)}
              className={cn(
                "min-h-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start underline-offset-4 hover:underline",
                ring,
              )}
              suppressHydrationWarning
            >
              {name}
            </button>
          ) : (
            name
          )}
        </Heading>
        {dragOptions.onCreate && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.create(name)}
            onClick={(press) => drag.press({ date: active }, press.nativeEvent)}
            className="print:hidden"
            suppressHydrationWarning
          >
            <PlusIcon aria-hidden="true" />
          </Button>
        )}
      </div>
      {events.length === 0 ? (
        <p
          data-slot="event-calendar-month-empty"
          className="m-0 pb-1 text-muted-foreground text-sm"
        >
          {words.empty}
        </p>
      ) : (
        <ul
          data-slot="event-calendar-month-events"
          className="m-0 grid list-none grid-cols-[minmax(3rem,max-content)_minmax(0,1fr)] gap-x-3 gap-y-1.5 p-0"
        >
          {events.map((event) => {
            const when = whenOf(event);
            return (
              <li
                key={event.id}
                data-slot="event-calendar-month-event"
                className="group/event col-span-2 grid grid-cols-subgrid"
              >
                {/* The name of the event says it too, with its day. */}
                <span
                  aria-hidden="true"
                  data-slot="event-calendar-month-when"
                  className="grid content-center justify-items-end text-muted-foreground text-xs tabular-nums leading-4"
                >
                  {when.map((text) => (
                    <bdi key={text} suppressHydrationWarning>
                      {text}
                    </bdi>
                  ))}
                </span>
                <EventCalendarPiece
                  drag={drag}
                  event={event}
                  showTime={false}
                  className="min-h-10 justify-center"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * The weeks of a month in an EventCalendar, with the events in their days: a long one as a bar over all
 * of them. Where it is narrow, the days have dots and the events of one day stand in a list below.
 */
export const EventCalendarMonth = forwardRef<HTMLDivElement, EventCalendarMonthProps>(
  function EventCalendarMonth(
    {
      weeks = "auto",
      maxLanes = "auto",
      weekends = true,
      showWeekNumbers = false,
      density = "auto",
      onDayPress,
      renderMore,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const { date, settings } = useEventCalendar();
    const { rows, span } = date
      ? shownWeeks(weeks, weekends, date, settings)
      : { rows: [], span: { unit: "month" } as const };
    const calendar = useEventCalendar(span);
    const { locale, timeZone, weekStartsOn, weekend } = settings;
    const rolls = span.unit === "week";

    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const list = useRef<HTMLDivElement>(null);
    const hint = useId();
    const drag = useEventCalendarDrag(calendar, root);

    // ---- How much there is room for. Before that is known, both forms are drawn and the browser
    // shows one of them, so that a server's page is right on a phone too.

    const [fit, setFit] = useState<{ isNarrow: boolean; lanes: number } | null>(null);
    const isCompact = density === "auto" ? (fit?.isNarrow ?? null) : density === "compact";
    const max = maxLanes === "auto" ? (fit?.lanes ?? 2) : Math.max(1, Math.trunc(maxLanes) || 1);
    const measure = () => {
      const box = root.current;
      if (!box) return;
      const width = box.clientWidth;
      // In a closed tab: it goes on as it was, and is measured when the tab opens.
      if (width === 0 && fit) return;
      const page = box.ownerDocument;
      const rem = Number.parseFloat(getComputedStyle(page.documentElement).fontSize) || 16;
      const isNarrow = width > 0 && width < WIDE * rem;
      const room = box.querySelector("[data-slot=event-calendar-month-lanes]")?.clientHeight;
      const lanes = room ? Math.floor((room + GAP) / (1.5 * rem + GAP)) : (fit?.lanes ?? 2);
      if (fit?.isNarrow === isNarrow && fit.lanes === lanes) return;
      setFit({ isNarrow, lanes: Math.max(1, lanes) });
    };
    useResizeObserver(root, measure);
    // Also when the month has another number of weeks.
    useIsomorphicLayoutEffect(measure);

    // ---- The one day that the Tab key comes to.

    const all = rows.flat();
    const [spot, setSpot] = useState({ base: date, day: date });
    const isSpot = spot.base === date && spot.day !== null && all.includes(spot.day);
    // The calendar may be about a day off that isn't shown.
    const near = all.find((day) => date !== null && day >= date) ?? all.at(-1) ?? "";
    const active = isSpot && spot.day ? spot.day : near;
    const cellOf = (day: PlainDate) =>
      root.current?.querySelector<HTMLElement>(`[role=gridcell][data-date="${day}"]`);

    const isWanted = useRef(false);
    /** The day of the event that is on its way, or was a moment ago. */
    const landed = useRef<PlainDate | null>(null);
    useIsomorphicLayoutEffect(() => {
      if (drag.lifted) {
        const { startDate, endDate } = eventSpan(drag.lifted, timeZone);
        landed.current = all.find((day) => day >= startDate && day <= endDate) ?? null;
      }
      if (!isWanted.current) return;
      isWanted.current = false;
      cellOf(active)?.focus({ preventScroll: true });
      cellOf(active)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
    // An event that was put down may be behind a count now, and the focus was on it. One that has left
    // the list of its day leaves the list there, for the next one to be moved.
    useFocusHandover(root, drag.events, () =>
      cellOf(isCompact ? active : (landed.current ?? active)),
    );

    const goTo = (day: PlainDate) => {
      // Days beside the month are in sight as well. In the compact form the other views follow, too;
      // but weeks that roll would roll away under the finger.
      if (!all.includes(day) || (isCompact && !rolls)) calendar.setDate(day);
      setSpot({ base: date, day });
      isWanted.current = true;
    };

    if (!date) {
      return (
        <div
          ref={ref}
          data-slot="event-calendar-month"
          className={cn("min-h-[22rem] md:min-h-[45rem]", className)}
          {...props}
        />
      );
    }

    // ---- The words.

    const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    const words: EventCalendarMonthLabels = { ...english, ...Object.fromEntries(given) };
    const dayName = (day: PlainDate) =>
      formatDate(day, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });

    // ---- The keys.

    /** What the focus can go to in a day, from its number down to the count. */
    const stopsOf = (day: PlainDate): HTMLElement[] => {
      if (isCompact) {
        return [...(list.current?.querySelectorAll<HTMLElement>("button[data-event-id]") ?? [])];
      }
      const cell = cellOf(day);
      const column = Number(cell?.dataset.column);
      const items = cell?.closest("[role=row]")?.querySelectorAll<HTMLElement>("[data-lane]") ?? [];
      return [...items]
        .filter(({ dataset }) => Number(dataset.first) <= column && column <= Number(dataset.last))
        .sort((a, b) => Number(a.dataset.lane) - Number(b.dataset.lane))
        .flatMap((item) => item.querySelector<HTMLElement>("[tabindex]") ?? []);
    };
    const isForward = (key: KeyboardEvent<HTMLElement>) => {
      const isRtl = getComputedStyle(key.currentTarget).direction === "rtl";
      return key.key === "ArrowDown" || key.key === (isRtl ? "ArrowLeft" : "ArrowRight");
    };
    const isPlain = (key: KeyboardEvent<HTMLElement>) =>
      !(key.ctrlKey || key.metaKey || key.altKey || key.shiftKey || key.nativeEvent.isComposing) &&
      // The list behind a count is inside for React, and elsewhere on the page.
      key.currentTarget.contains(key.target as Node);

    /** From one event to the next, and back to the day. */
    const onEventKey = (key: KeyboardEvent<HTMLElement>) => {
      if (!isPlain(key)) return;
      if (key.key === "Escape") cellOf(active)?.focus();
      else if (key.key.startsWith("Arrow")) {
        const stops = stopsOf(active);
        const at = stops.indexOf(key.target as HTMLElement);
        if (at < 0) return;
        stops[at + (isForward(key) ? 1 : -1)]?.focus();
      } else return;
      key.preventDefault();
      // It ends this, and not the dialog around it.
      key.stopPropagation();
    };

    const step = (from: PlainDate, by: number): PlainDate => {
      let day = addDays(from, by);
      const isHidden = () => !weekends && weekend.includes(weekdayOf(day)) && !all.includes(day);
      for (let tries = 0; tries < 6 && isHidden(); tries++) day = addDays(day, by);
      return day;
    };
    const page = (by: 1 | -1) =>
      rolls ? addDays(active, by * rows.length * 7) : addMonths(active, by);
    const onKeyDown = (key: KeyboardEvent<HTMLElement>) => {
      const { onCreate } = calendar.dragOptions;
      if (onCreate && isPlain(key) && matchesHotkey(key, "c")) {
        key.preventDefault();
        drag.startCreate({ date: active });
        return;
      }
      if (!isPlain(key)) return;
      const target = key.target as HTMLElement;
      if (target.getAttribute("role") !== "gridcell") {
        onEventKey(key);
        return;
      }
      const row = rows.find((days) => days.includes(active)) ?? [];
      const by = key.key === "ArrowUp" || key.key === "ArrowDown" ? 7 : 1;
      if (key.key.startsWith("Arrow")) goTo(step(active, isForward(key) ? by : -by));
      else if (key.key === "Home") goTo(row[0] ?? active);
      else if (key.key === "End") goTo(row.at(-1) ?? active);
      else if (key.key === "PageUp") goTo(page(-1));
      else if (key.key === "PageDown") goTo(page(1));
      else if (key.key === "Enter" || key.key === " ") {
        const stops = stopsOf(active);
        const isEvent = ({ dataset }: HTMLElement) => dataset.slot !== "event-calendar-month-open";
        (stops.find(isEvent) ?? stops[0] ?? list.current)?.focus();
      } else return;
      key.preventDefault();
    };
    const onFocus = ({ target, currentTarget }: FocusEvent<HTMLElement>) => {
      const cell = target.closest<HTMLElement>("[role=gridcell]");
      const day = cell?.dataset.date;
      if (!day || day === active || !currentTarget.contains(cell)) return;
      // A long event stands in the cell of its first day, and one may have come to it from a later one.
      if (target !== cell && stopsOf(active).includes(target)) return;
      setSpot({ base: date, day });
    };

    const canOpen = calendar.view !== "day" && calendar.views.some(({ value }) => value === "day");
    const month: Month = {
      ...{ calendar, drag, words, isCompact, max, active, dayName, renderMore },
      least: maxLanes === "auto" ? 1 : max,
      own: rolls ? null : monthOf(date),
      choose: goTo,
      open:
        onDayPress || canOpen
          ? (day, { currentTarget, nativeEvent }) => {
              if (onDayPress) onDayPress(day, { element: currentTarget, event: nativeEvent });
              else calendar.openDay(day);
            }
          : undefined,
    };

    // The usual way of a country to count weeks, as in Calendar.
    const minimalDays = weekStartsOn === 1 ? 4 : 1;
    const tracks = showWeekNumbers
      ? "grid grid-cols-[2rem_repeat(var(--glowyx-event-calendar-month-days),minmax(0,1fr))]"
      : "grid grid-cols-[repeat(var(--glowyx-event-calendar-month-days),minmax(0,1fr))]";
    const weekday = (day: PlainDate, style: "long" | "short" | "narrow") =>
      formatDate(day, { locale, parts: { weekday: style } });
    // In a narrow column a letter has to do where the short names are long, as in Arabic.
    const isLong = rows[0]?.some((day) => weekday(day, "short").length > 4);
    // All months are as high as each other, so what stands below keeps its place.
    const height = rolls ? rows.length * 8.5 + 2 : 45;

    return (
      <div
        ref={ref}
        data-slot="event-calendar-month"
        className={cn("@container/event-calendar-month relative flex min-w-0 flex-col", className)}
        {...mergeProps<"div">(drag.rootProps, props)}
      >
        <div
          role="grid"
          aria-label={calendar.title}
          aria-describedby={hint}
          data-slot="event-calendar-month-grid"
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          className={cn(
            "flex min-h-0 flex-col overflow-y-auto overflow-x-clip",
            isCompact === false && "rounded-b-xl",
            isCompact === null && "@min-[40rem]/event-calendar-month:rounded-b-xl",
            maxLanes === "auto" &&
              isCompact !== true &&
              "flex-[1_1_var(--glowyx-event-calendar-month-height)]",
            maxLanes === "auto" &&
              isCompact === null &&
              "@max-[40rem]/event-calendar-month:flex-none",
          )}
          style={
            {
              "--glowyx-event-calendar-month-height": `${height}rem`,
              "--glowyx-event-calendar-month-days": rows[0]?.length ?? 7,
            } as CSSProperties
          }
          suppressHydrationWarning
        >
          <div
            role="row"
            data-slot="event-calendar-month-weekdays"
            className={cn(tracks, "h-8 shrink-0")}
          >
            {rows[0]?.map((day) => (
              <div
                key={day}
                role="columnheader"
                aria-label={weekday(day, "long")}
                data-slot="event-calendar-month-weekday"
                className={cn(
                  "min-w-0 self-center truncate text-center text-muted-foreground text-xs",
                  showWeekNumbers && "first:col-start-2",
                )}
                suppressHydrationWarning
              >
                {isLong && isCompact !== false ? (
                  <>
                    {isCompact === null && (
                      <span
                        data-slot="event-calendar-month-short"
                        className="@max-[40rem]/event-calendar-month:hidden"
                      >
                        {weekday(day, "short")}
                      </span>
                    )}
                    <span
                      data-slot="event-calendar-month-letter"
                      className={cn(
                        isCompact === null && "@min-[40rem]/event-calendar-month:hidden",
                      )}
                    >
                      {weekday(day, "narrow")}
                    </span>
                  </>
                ) : (
                  weekday(day, "short")
                )}
              </div>
            ))}
          </div>
          <div
            role="rowgroup"
            data-slot="event-calendar-month-weeks"
            className="grid flex-1 auto-rows-[1fr]"
          >
            {rows.map((days) => {
              const { week } = weekOf(startOfWeek(days[0] ?? date, weekStartsOn), {
                weekStartsOn,
                minimalDays,
              });
              return (
                <div
                  key={days[0]}
                  role="row"
                  data-slot="event-calendar-month-week"
                  className={cn(tracks, "border-border border-t")}
                >
                  {showWeekNumbers && (
                    <div
                      role="rowheader"
                      aria-label={settings.labels.week(week)}
                      data-slot="event-calendar-month-week-number"
                      className="pt-2.5 text-center text-[0.6875rem] text-muted-foreground tabular-nums leading-none"
                      suppressHydrationWarning
                    >
                      {new Intl.NumberFormat(locale).format(week)}
                    </div>
                  )}
                  <Week month={month} days={days} />
                </div>
              );
            })}
          </div>
        </div>
        {isCompact !== false && (
          <DayList month={month} hint={hint} box={list} onKeyDown={onEventKey} />
        )}
        <span hidden id={hint} data-slot="event-calendar-month-hint">
          {words.hint(calendar.dragOptions.onCreate !== undefined)}
        </span>
        {drag.region}
      </div>
    );
  },
);
