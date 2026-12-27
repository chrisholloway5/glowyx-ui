// biome-ignore-all lint/a11y/useSemanticElements: an event lies over many cells, which it can't in a table
// biome-ignore-all lint/a11y/useFocusableInteractive: the cells have their tabindex, and rows and heads need none
// biome-ignore-all lint/a11y/useKeyWithClickEvents: the grid has the keys of all its cells
"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import {
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactNode,
  type RefObject,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type UseEventCalendarDragReturn,
  useEventCalendarDrag,
} from "../../hooks/use-event-calendar-drag.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { useResizeObserver } from "../../hooks/use-resize-observer.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { formatDate, formatDateRange, formatTimeOfDay } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  clampDate,
  daysBetween,
  minutesToTime,
  monthOf,
  type PlainDate,
  type PlainTime,
  startOfWeek,
  timeToMinutes,
  type Weekday,
} from "../../lib/date-utils.js";
import type { EventSlot } from "../../lib/event-drag-math.js";
import { type CalendarEvent, eventSpan } from "../../lib/event-layout.js";
import { matchesHotkey } from "../../lib/hotkey.js";
import {
  bookedMinutes,
  dayAtPlace,
  mayBeOn,
  nightly,
  placeOfDay,
  placeOfMoment,
  type ResourceScale,
  type ScheduleAxis,
  type ScheduleBar,
  type ScheduleLine,
  type ScheduleRowLayout,
  type ScheduleSlot,
  type ScheduleUnit,
  scheduleAxis,
  scheduleBar,
  scheduleLane,
  scheduleLines,
  scheduleResources,
  scheduleRow,
  unitsAt,
} from "../../lib/resource-schedule.js";
import { toWallTime } from "../../lib/time-zone.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import {
  type EventCalendarSpan,
  type UseEventCalendarReturn,
  useEventCalendar,
} from "./event-calendar.js";
import { EventCalendarOrigin, EventCalendarPiece } from "./event-calendar-parts.js";
import {
  type ResourceSchedulerMoveLabels,
  ResourceSchedulerPanel,
} from "./resource-scheduler-move.js";
import { Skeleton } from "./skeleton.js";

/** Somebody or something that has a row: a person, a room, a car. Or a group of them. */
export interface ResourceSchedulerResource {
  /** The `resourceId` of its events. */
  id: string;
  label: string;
  /** Below the name, such as a role or how many beds a room has. */
  description?: string | undefined;
  /** Before the name: an Avatar or an icon. */
  media?: ReactNode | undefined;
  /** Makes it the head of a group, which folds. It has no events of its own then. */
  children?: readonly ResourceSchedulerResource[] | undefined;
}

/** A time behind the events: a holiday for all, or when one of them is away. */
export interface ResourceSchedulerBackground {
  /** A day, or a time in one of the forms that events have. */
  start: string;
  /** The last day, or the moment at which it is over. */
  end: string;
  label?: string | undefined;
  /** Default `"default"`. */
  tone?: Tone | undefined;
  /** Whose row it is for. Default: all. */
  resourceId?: string | undefined;
}

/** All words that the scheduler writes, besides those of the calendar around it. */
export interface ResourceSchedulerLabels extends ResourceSchedulerMoveLabels {
  /** Stands above the names. Default "Name". */
  resources: string;
  /** How many events a cell has, which its name says at the end. "2 events". */
  events: (count: number) => string;
  /** Names a cell. "Ana, Thursday 24 December, 2 events". */
  cell: (resource: string, days: string, events: string) => string;
  /** "Thursday 24 December, today". */
  today: (day: string) => string;
  /** What describes the grid to a screen reader. */
  hint: (canCreate: boolean) => string;
  /** Stands there when `resources` is empty. Default "There is nobody and nothing to plan for yet". */
  empty: string;
  /** Names the list of the backgrounds that are for all. Default "Special days". */
  background: string;
}

const english: ResourceSchedulerLabels = {
  resources: "Name",
  events: (count) => (count === 0 ? "no events" : count === 1 ? "1 event" : `${count} events`),
  cell: (resource, days, events) => `${resource}, ${days}, ${events}`,
  today: (day) => `${day}, today`,
  hint: (canCreate) =>
    `Enter goes to the events of a cell, Escape comes back.${canCreate ? " C makes a new event." : ""}`,
  empty: "There is nobody and nothing to plan for yet",
  background: "Special days",
  row: "Row",
  starts: "Starts",
  ends: "Ends",
  backwards: "It ends before it begins.",
  move: "Move",
  cancel: "Cancel",
  refused: "It can’t be moved there.",
  failed: "That didn’t work. Nothing has been changed.",
};

/** Which days are shown, from the day of the calendar around it. */
export interface ResourceSchedulerSpan {
  unit: "day" | "week" | "month" | "year";
  /** How many days or weeks. Default `1`. */
  count?: number | undefined;
}

export interface ResourceSchedulerOwnProps {
  /** The rows from top to bottom. One with `children` is the head of a group. */
  resources: readonly ResourceSchedulerResource[];
  /**
   * What a step along the line is. Hours show when somebody is there, days who is there at all, weeks a
   * long plan. Default `"day"`.
   */
  scale?: ResourceScale | undefined;
  /**
   * Which days there are, and how far the arrows of the calendar go: `{ unit: "month" }` or
   * `{ unit: "week", count: 2 }`. Default: one day of hours, a week of days, 12 weeks.
   */
  span?: ResourceSchedulerSpan | undefined;
  /** The least width of an hour, a day or a week, in px. It grows with the text size. Default 56, 44 and 88. A day of roomy bars has 88 too. */
  unitWidth?: number | undefined;
  /** How high a bar is: 24, 28 or 44 px, the last with its times below the title. Default `"default"`. */
  rowHeight?: "compact" | "default" | "roomy" | undefined;
  /** The first hour that is shown of a day, on the scale of hours. Default `0`. */
  startHour?: number | undefined;
  /** The hour it ends at. Default `24`. */
  endHour?: number | undefined;
  /** Starts and ends are put on multiples of so many minutes, on the scale of hours. Default `15`. */
  snapMinutes?: number | undefined;
  /** Where the hours are scrolled to when they appear. Default `"08:00"`. */
  scrollTo?: PlainTime | "now" | undefined;
  /**
   * Whole days are nights: a booking goes from noon to noon, so that leaving and arriving share a day.
   * Its `end` is the day of leaving. Default `false`.
   */
  nights?: boolean | undefined;
  /** Times that lie behind the events. */
  background?: readonly ResourceSchedulerBackground[] | undefined;
  /** The ids of the groups that are folded. */
  folded?: readonly string[] | undefined;
  defaultFolded?: readonly string[] | undefined;
  onFoldedChange?: ((folded: readonly string[]) => void) | undefined;
  /** Stands at the end of a name, such as the hours booked. It counts the days that are shown. */
  renderTotal?:
    | ((
        resource: ResourceSchedulerResource,
        details: { events: readonly CalendarEvent[]; minutes: number },
      ) => ReactNode)
    | undefined;
  /** Draws the name of a row in place of the media, the label and the description. */
  renderResource?: ((resource: ResourceSchedulerResource) => ReactNode) | undefined;
  /**
   * Your own content in the panel that a press on an event opens, such as a button to delete it. With
   * `onEventPress` of the calendar there is no panel.
   */
  renderDetails?: ((event: CalendarEvent, details: { close: () => void }) => ReactNode) | undefined;
  /** Stands there when `resources` is empty, in place of a line of text. */
  empty?: ReactNode | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof ResourceSchedulerLabels]?: ResourceSchedulerLabels[Name] | undefined }
    | undefined;
}

export type ResourceSchedulerProps = ResourceSchedulerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof ResourceSchedulerOwnProps | "children">;

/** In rem and px: a bar, and the room between two of them. */
const BAR = { compact: 1.5, default: 1.75, roomy: 2.75 };
const GAP = 4;
/** A row's, in px, before the browser has measured it. */
const heightOf = (rowHeight: keyof typeof BAR, lanes: number) =>
  lanes * (BAR[rowHeight] * 16 + GAP) + GAP;
const WIDTH = { hour: 56, day: 44, week: 88 };
const SPAN = {
  hour: { unit: "day" },
  day: { unit: "week" },
  week: { unit: "week", count: 12 },
} as const;
/** The least length of a bar in px, so that a finger finds it. */
const LEAST = 24;
/** So many cells of a row are drawn before the browser has said what there is room for. */
const FIRST = 31;
const DAY = 1440;

/** What lies behind the rows, or over them, beside the names. */
const layer =
  "pointer-events-none absolute inset-y-0 start-(--glowyx-resource-scheduler-side) end-0";
const none: readonly CalendarEvent[] = [];
const isInHours = (minute: number, first: number, last: number) =>
  minute >= first * 60 && minute <= last * 60;
const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;
/** "8 AM", "8:30 AM" or "08:30". */
const shortTime = (time: PlainTime, { locale, hourCycle }: UseEventCalendarReturn["settings"]) =>
  hourCycle === 12 && time.endsWith(":00")
    ? formatDate(`2000-01-01T${time}`, { locale, hourCycle, parts: { hour: "numeric" } })
    : formatTimeOfDay(time, { locale, hourCycle });
const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";
const ring =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";
/** What a row and the heads share: the place of the names, and the line beside it. */
const beside =
  "relative min-w-0 flex-1 grid grid-cols-(--glowyx-resource-scheduler-columns) @max-[40rem]/resource-scheduler:w-full";
const names =
  "sticky start-0 z-10 bg-card w-(--glowyx-resource-scheduler-side) shrink-0 border-border border-e @max-[40rem]/resource-scheduler:border-e-0";

/** The days that are shown, and what the calendar has to know of them. */
function shownDays(
  wanted: ResourceSchedulerSpan,
  date: PlainDate,
  weekStartsOn: Weekday,
): { start: PlainDate; end: PlainDate; span: EventCalendarSpan } {
  const { unit } = wanted;
  if (unit === "year") {
    const year = date.slice(0, 4);
    return { start: `${year}-01-01`, end: `${year}-12-31`, span: { unit } };
  }
  if (unit === "month") {
    const start = `${monthOf(date)}-01`;
    const range = { start, end: addDays(addMonths(start, 1), -1) };
    return { ...range, span: { unit, range } };
  }
  const count = Math.max(1, Math.trunc(wanted.count ?? 1) || 1);
  const start = unit === "week" ? startOfWeek(date, weekStartsOn) : date;
  const days = count * (unit === "week" ? 7 : 1);
  return { start, end: addDays(start, days - 1), span: { unit, count } };
}

const isSame = (a: readonly unknown[], b: readonly unknown[]) =>
  a === b || (a.length === b.length && a.every((each, i) => each === b[i]));

const isAlike = (a: object, b: object) =>
  a === b || (isSame(Object.keys(a), Object.keys(b)) && isSame(Object.values(a), Object.values(b)));

/**
 * The same list for as long as the same events are in it: a year of bookings isn't laid out twice. By what
 * is in them, since one that is being saved in its new place is another object at each render.
 */
function useKept<Item extends object>(list: readonly Item[]): readonly Item[] {
  const [kept, setKept] = useState(list);
  const isKept =
    kept === list ||
    (kept.length === list.length && kept.every((each, i) => isAlike(each, list[i] as Item)));
  if (isKept) return kept;
  setKept(list);
  return list;
}

/** What each row is told. */
interface Scheduler {
  calendar: UseEventCalendarReturn;
  drag: UseEventCalendarDragReturn<unknown>;
  axis: ScheduleAxis;
  words: ResourceSchedulerLabels;
  rowHeight: keyof typeof BAR;
  options: { nights: boolean; least: number };
  /** Between which places something is drawn. */
  view: { from: number; to: number };
  /** The cells of these are in every row, wherever the view is. */
  extra: { first: number; last: number } | null;
  /** The event that has the focus or an open panel, which stays in the page. */
  held: string | null;
  nameOf: (unit: ScheduleUnit) => string;
  /** The names of what lies behind a cell, for all rows or for one. */
  behind: (unit: ScheduleUnit, resourceId: string) => string[];
  background: readonly (ResourceSchedulerBackground & { key: string; bar: ScheduleBar })[];
  press: (event: CalendarEvent) => void;
  rows: {
    eventsOf: (id: string) => readonly CalendarEvent[];
    layoutOf: (id: string) => ScheduleRowLayout;
  };
  folded: readonly string[];
  fold: (id: string, isFolded: boolean) => void;
  renderTotal: ResourceSchedulerOwnProps["renderTotal"];
  renderResource: ResourceSchedulerOwnProps["renderResource"];
}

const percent = (part: number, { size }: ScheduleAxis) => `${(100 * part) / size}%`;
const placeStyle = ({ from, to }: { from: number; to: number }, axis: ScheduleAxis) => ({
  insetInlineStart: percent(from, axis),
  width: percent(to - from, axis),
});

/** The cells of a row, with the events in the cell in which each begins. */
function Cells({
  scheduler,
  resource,
  layout,
  active,
}: {
  scheduler: Scheduler;
  resource: ResourceSchedulerResource;
  layout: ScheduleRowLayout;
  /** The cell that the Tab key comes to, when it is in this row. */
  active: number | null;
}) {
  const { calendar, drag, axis, words, rowHeight, options, view, extra, held } = scheduler;
  const { settings, today, dragOptions } = calendar;
  const { timeZone, weekend } = settings;
  const { id, label } = resource;
  const canCreate = dragOptions.onCreate !== undefined;
  const isHours = axis.scale === "hour";

  const isNear = ({ from, to }: { from: number; to: number }) => to > view.from && from < view.to;
  const isGone = (event: CalendarEvent) => drag.hasLeft(event);
  const bars = layout.bars.filter((bar) => isNear(bar) || bar.event.id === held);
  const lifted = drag.lifted?.resourceId === id ? drag.lifted : null;
  const over = lifted && scheduleBar(axis, lifted, options);
  const drawn = over
    ? [...bars, { ...over, lane: scheduleLane(layout, over), isOver: true }]
    : bars;

  const wanted = new Set<number>();
  const window = unitsAt(axis, view);
  for (let i = window.first; i <= window.last; i++) wanted.add(i);
  for (let i = extra?.first ?? 0; i <= (extra?.last ?? -1); i++) wanted.add(i);
  const inUnit = new Map<number, (ScheduleBar & { isOver?: boolean })[]>();
  for (const bar of drawn) {
    const { first } = unitsAt(axis, bar);
    wanted.add(first);
    const others = inUnit.get(first);
    if (others) others.push(bar);
    else inUnit.set(first, [bar]);
  }
  if (active !== null) wanted.add(active);

  const timesOf = (event: CalendarEvent) => {
    const { allDay, startMinute, endMinute } = eventSpan(event, timeZone);
    if (allDay) return null;
    // The name of the event has them in words.
    const [from = "", to = ""] = [startMinute, endMinute].map((minute) =>
      shortTime(minutesToTime(minute), settings),
    );
    // "12:30–8 PM": what both end with is written once.
    const [half = ""] = /\P{Nd}*$/u.exec(to) ?? [];
    return `${half && from.endsWith(half) ? from.slice(0, -half.length) : from}–${to}`;
  };

  const drawBar = (bar: ScheduleBar & { isOver?: boolean }) => {
    const { event, lane, startsBefore, endsAfter, isOver } = bar;
    const isLeft = !isOver && isGone(event);
    const times = rowHeight === "roomy" && !isLeft ? timesOf(event) : null;
    return (
      <div
        key={isLeft ? `${event.id}/left` : event.id}
        data-slot="resource-scheduler-bar"
        className={cn(
          "group/event absolute z-[1] px-px has-focus-visible:z-[3]",
          isOver && "z-[4]",
        )}
        style={{
          ...placeStyle(bar, axis),
          top: `calc(${lane} * (var(--glowyx-resource-scheduler-bar) + ${GAP}px) + ${GAP}px)`,
          height: "var(--glowyx-resource-scheduler-bar)",
          minWidth: LEAST,
        }}
      >
        {isLeft ? (
          <EventCalendarOrigin />
        ) : (
          <EventCalendarPiece
            drag={drag}
            event={event}
            tabIndex={-1}
            layout={rowHeight === "roomy" ? "block" : "line"}
            showTime={false}
            startsBefore={startsBefore}
            endsAfter={endsAfter}
            along="days"
            edges={[
              ...(startsBefore ? [] : (["start"] as const)),
              ...(endsAfter ? [] : (["end"] as const)),
            ]}
            aria-label={`${calendar.nameOf(event)}, ${label}`}
            {...(!calendar.onEventPress && { onClick: () => scheduler.press(event) })}
            className={cn(
              // Not `overflow-hidden`: that would hold the title of a long bar at its own start.
              "h-full min-h-0 overflow-clip",
              "[&>[data-slot=event-calendar-event-look]>*]:sticky [&>[data-slot=event-calendar-event-look]>*]:start-[calc(var(--glowyx-resource-scheduler-side)+0.5rem)]",
              // A grip that stands upright: the ends are pulled sideways.
              "[&>[data-slot=event-calendar-handle]]:after:inset-y-0 [&>[data-slot=event-calendar-handle]]:after:my-auto [&>[data-slot=event-calendar-handle]]:after:h-3 [&>[data-slot=event-calendar-handle]]:after:w-0.5",
              rowHeight === "roomy" &&
                "justify-center gap-0 py-0.5 [&_[data-slot=event-calendar-event-title]]:truncate",
            )}
          >
            {times && (
              <bdi
                data-slot="resource-scheduler-bar-times"
                className="sticky start-[calc(var(--glowyx-resource-scheduler-side)+0.5rem)] max-w-full truncate tabular-nums"
                suppressHydrationWarning
              >
                {times}
              </bdi>
            )}
          </EventCalendarPiece>
        )}
      </div>
    );
  };

  /** A press on an empty place makes an event there. */
  const onClick = (press: MouseEvent<HTMLElement>) => {
    const target = press.target as HTMLElement;
    const place = target.closest<HTMLElement>("[data-place]");
    if (!canCreate || !place || !press.currentTarget.contains(place)) return;
    const slot = JSON.parse(place.dataset.eventSlot ?? "{}") as EventSlot;
    const { startMinute, endMinute } = slot;
    if (startMinute === undefined || endMinute === undefined) {
      drag.press(slot, press.nativeEvent);
      return;
    }
    const { left, right, width } = place.getBoundingClientRect();
    const part = (isRtl(place) ? right - press.clientX : press.clientX - left) / (width || 1);
    const half = Math.floor((startMinute + part * (endMinute - startMinute)) / 30) * 30;
    const first = Math.max(startMinute, half);
    drag.press(
      { ...slot, startMinute: first, endMinute: Math.min(endMinute, first + 60) },
      press.nativeEvent,
    );
  };

  return (
    <div
      data-slot="resource-scheduler-line"
      className={beside}
      style={{
        minHeight: `calc(${layout.lanes} * (var(--glowyx-resource-scheduler-bar) + ${GAP}px) + ${GAP}px)`,
      }}
    >
      {[...wanted]
        .sort((a, b) => a - b)
        .map((index) => {
          const unit = axis.units[index];
          if (!unit) return null;
          const count = layout.bars.filter(
            (bar) => bar.to > unit.from && bar.from < unit.to,
          ).length;
          const isToday = today !== null && unit.start <= today && today <= unit.end;
          const isOff =
            axis.scale !== "week" && weekend.includes(weekdayOf(unit.start)) && !isToday;
          const days = [scheduler.nameOf(unit), ...scheduler.behind(unit, id)].join(", ");
          return (
            <div
              key={unit.start}
              role="gridcell"
              aria-colindex={index + 2}
              tabIndex={index === active ? 0 : -1}
              data-slot="resource-scheduler-cell"
              data-unit={index}
              data-today={isToday ? "" : undefined}
              data-weekend={isOff ? "" : undefined}
              onClick={onClick}
              className={cn(
                "flex min-w-0 border-border border-s first-of-type:border-s-transparent",
                "data-today:not-data-hours:bg-(--glowyx-resource-scheduler-today,--theme(--color-primary/8%)) data-weekend:bg-muted/60",
                "focus-visible:z-[5] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
                // Forced colours have the outline alone, and what lies round a cell would hide it.
                "forced-colors:focus-visible:-outline-offset-2",
              )}
              data-hours={isHours ? "" : undefined}
              style={{ gridColumn: index + 1 }}
            >
              <span
                data-slot="resource-scheduler-cell-name"
                className="sr-only"
                suppressHydrationWarning
              >
                {words.cell(label, days, words.events(count))}
              </span>
              {unit.slots.map(({ from, to, ...slot }) => {
                return (
                  <div
                    key={from}
                    aria-hidden="true"
                    data-slot="resource-scheduler-place"
                    data-place=""
                    {...drag.getSlotProps({
                      ...{ ...slot, resourceId: id },
                      ...(isHours && { orientation: "horizontal" }),
                    })}
                    className={cn(
                      "h-full min-w-0",
                      canCreate && "hover:bg-foreground/5",
                      isHours &&
                        "bg-[linear-gradient(to_right,--theme(--color-border)_1px,transparent_1px)] bg-size-[calc(100%/var(--glowyx-resource-scheduler-hours))_100%]",
                    )}
                    style={
                      {
                        flex: `${to - from} 1 0`,
                        "--glowyx-resource-scheduler-hours": (to - from) / 60,
                      } as CSSProperties
                    }
                  />
                );
              })}
              {inUnit.get(index)?.map(drawBar)}
            </div>
          );
        })}
      {scheduler.background.map(
        ({ key, bar, label: name, tone = "default", resourceId }) =>
          resourceId === id &&
          isNear(bar) && (
            <div
              key={key}
              aria-hidden="true"
              data-slot="resource-scheduler-absence"
              className={cn(
                "pointer-events-none absolute inset-y-0 overflow-clip bg-(--glowyx-tone)/12 px-2 py-1 text-[0.6875rem] text-muted-foreground leading-4 [print-color-adjust:exact] forced-colors:border-[CanvasText] forced-colors:border-x forced-colors:border-dashed",
                "bg-[image:repeating-linear-gradient(-45deg,transparent_0_5px,color-mix(in_oklab,var(--glowyx-tone)_18%,transparent)_5px_6px)]",
                toneRing[tone],
              )}
              style={placeStyle(bar, axis)}
            >
              <span
                data-slot="resource-scheduler-absence-label"
                className="sticky start-[calc(var(--glowyx-resource-scheduler-side)+0.5rem)] inline-block max-w-full truncate"
              >
                {name}
              </span>
            </div>
          ),
      )}
    </div>
  );
}

/** One row: the head of a group, or a name with its cells. Scrolling draws only those that come. */
const Row = memo(function Row({
  scheduler,
  line,
  index,
  gap,
  measure: rowRef,
  active,
}: {
  scheduler: Scheduler;
  line: ScheduleLine<ResourceSchedulerResource>;
  index: number;
  gap: number;
  measure: (element: Element | null) => void;
  /** The cell that the Tab key comes to, when it is in this row. */
  active: number | null;
}) {
  const { axis, rows, calendar } = scheduler;
  const { locale } = calendar.settings;
  const { resource, depth, count } = line;
  const shared = {
    ...{ role: "row", "data-row": index, "aria-rowindex": index + 2, ref: rowRef },
    style: { marginTop: gap || undefined },
  };
  const inset = depth > 0 ? { paddingInlineStart: `${0.75 + depth}rem` } : undefined;
  if (count !== null) {
    const isFolded = scheduler.folded.includes(resource.id);
    return (
      <div
        {...shared}
        data-slot="resource-scheduler-group"
        className="relative z-[6] border-border border-b bg-muted last:border-b-0"
      >
        <div
          role="rowheader"
          aria-colindex={1}
          aria-colspan={axis.units.length + 1}
          data-slot="resource-scheduler-group-head"
          className="sticky start-0 z-10 w-[calc(100cqi-1rem)]"
        >
          <button
            type="button"
            aria-expanded={!isFolded}
            tabIndex={active === null ? -1 : 0}
            data-slot="resource-scheduler-fold"
            onClick={() => scheduler.fold(resource.id, !isFolded)}
            className={cn(
              "flex min-h-8 w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-1.5 px-3 py-1 text-start font-medium text-xs",
              ring,
              "focus-visible:ring-inset",
            )}
            style={inset}
          >
            <ChevronRightIcon
              aria-hidden="true"
              data-slot="resource-scheduler-chevron"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                isFolded ? "rtl:rotate-180" : "rotate-90",
              )}
            />
            <span data-slot="resource-scheduler-group-label" className="wrap-anywhere min-w-0">
              <bdi>{resource.label}</bdi>
            </span>
            <span
              data-slot="resource-scheduler-group-count"
              className="text-muted-foreground tabular-nums"
              suppressHydrationWarning
            >
              {new Intl.NumberFormat(locale).format(count)}
            </span>
          </button>
        </div>
      </div>
    );
  }
  const booked = rows.eventsOf(resource.id);
  const total = scheduler.renderTotal?.(resource, {
    ...{ events: booked, minutes: bookedMinutes(booked, axis) },
  });
  return (
    <div
      {...shared}
      data-slot="resource-scheduler-row"
      className="group/row flex border-border border-b last:border-b-0 @max-[40rem]/resource-scheduler:flex-col"
    >
      <div
        role="rowheader"
        aria-colindex={1}
        data-slot="resource-scheduler-name"
        className={cn(
          names,
          // Its own line at the end, since a holiday passes over the row's.
          "-mb-px border-b group-last/row:mb-0 group-last/row:border-b-0 @max-[40rem]/resource-scheduler:mb-0 @max-[40rem]/resource-scheduler:border-b-0",
          "flex items-center gap-2.5 px-3 py-1.5 @max-[40rem]/resource-scheduler:w-[calc(100cqi-1rem)] @max-[40rem]/resource-scheduler:pb-0",
        )}
        style={inset}
      >
        {scheduler.renderResource?.(resource) ?? (
          <>
            {resource.media && (
              <span
                aria-hidden="true"
                data-slot="resource-scheduler-media"
                className="flex shrink-0 items-center"
              >
                {resource.media}
              </span>
            )}
            <span data-slot="resource-scheduler-words" className="min-w-0 flex-1">
              <span
                data-slot="resource-scheduler-label"
                className="wrap-anywhere block font-medium text-sm leading-5"
              >
                <bdi>{resource.label}</bdi>
              </span>
              {resource.description && (
                <span
                  data-slot="resource-scheduler-description"
                  className="wrap-anywhere block text-muted-foreground text-xs"
                >
                  <bdi>{resource.description}</bdi>
                </span>
              )}
            </span>
          </>
        )}
        {total != null && total !== false && (
          <span
            data-slot="resource-scheduler-total"
            className="ms-auto shrink-0 text-muted-foreground text-xs tabular-nums"
            suppressHydrationWarning
          >
            {total}
          </span>
        )}
      </div>
      <Cells
        scheduler={scheduler}
        resource={resource}
        layout={rows.layoutOf(resource.id)}
        active={active}
      />
    </div>
  );
});

/** The rows near the view. */
function Rows({
  scheduler,
  lines,
  keep,
  scroller,
  onReady,
  activeRow,
  activeUnit,
  children,
}: {
  scheduler: Scheduler;
  lines: readonly ScheduleLine<ResourceSchedulerResource>[];
  /** Those that stay in the page, wherever the view is. */
  keep: readonly number[];
  scroller: RefObject<HTMLElement | null>;
  /** Is given what brings a row into view. */
  onReady: (toRow: (index: number) => void) => void;
  activeRow: number;
  activeUnit: number;
  children: ReactNode;
}) {
  const { rows, rowHeight } = scheduler;
  // Laying out the rows of thousands takes longer than a scrollbar that mends itself.
  const isMany = lines.length > 300;
  const { items, before, after, scrollToIndex } = useVirtualRows({
    ...{ count: lines.length, scroller, keep },
    getKey: (index) => lines[index]?.resource.id ?? index,
    estimate: (index) => {
      const line = lines[index];
      const isKnown = line?.count === null && !isMany;
      return heightOf(rowHeight, isKnown ? rows.layoutOf(line.resource.id).lanes : 1);
    },
  });
  useIsomorphicLayoutEffect(() => {
    onReady((index) => scrollToIndex(index, { align: "nearest" }));
  }, [onReady, scrollToIndex]);
  return (
    <div
      role="rowgroup"
      data-slot="resource-scheduler-rows"
      style={{ paddingTop: before, paddingBottom: after }}
    >
      {items.map(({ index, key, gap, measure }) => {
        const line = lines[index];
        const active = index === activeRow ? activeUnit : null;
        return line && <Row key={key} {...{ scheduler, line, index, gap, measure, active }} />;
      })}
      {children}
    </div>
  );
}

/** The two heads: months over days or weeks, or days over hours. */
function Heads({ scheduler, corner }: { scheduler: Scheduler; corner: ReactNode }) {
  const { calendar, axis, view, nameOf } = scheduler;
  const { today, settings } = calendar;
  const { locale, weekend } = settings;
  const { scale, units, hours, start, end, size } = axis;
  const isHours = scale === "hour";
  const window = unitsAt(axis, view);
  const drawn = units.slice(window.first, window.last + 1);
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const dayOf = (date: PlainDate) => number.format(Number(date.slice(8)));

  const months: { from: number; to: number; text: string }[] = [];
  for (let date = isHours ? "" : start; date && date <= end; ) {
    const next = addMonths(`${monthOf(date)}-01`, 1);
    const from = daysBetween(start, date);
    const text = formatDate(monthOf(date), { locale, dateStyle: "long" });
    months.push({ from, to: Math.min(size, daysBetween(start, next)), text });
    date = next;
  }
  // In a narrow column a letter has to do where the short names are long, as in Arabic.
  const weekday = (date: PlainDate, style: "short" | "narrow") =>
    formatDate(date, { locale, parts: { weekday: style } });
  const isLong = drawn.slice(0, 7).some((unit) => weekday(unit.start, "short").length > 4);

  const stuck = "sticky start-[calc(var(--glowyx-resource-scheduler-side)+0.5rem)]";
  // Always seen beside the lower head. Among hours it belongs to the upper one, which has the days.
  const cornerCell = (isNamed: boolean, isShown: boolean) => (
    <div
      {...(isNamed && { role: "columnheader", "aria-colindex": 1 })}
      data-slot="resource-scheduler-corner"
      className={cn(
        names,
        "flex items-end px-3 pb-1.5 text-muted-foreground text-xs @max-[40rem]/resource-scheduler:hidden",
      )}
    >
      <span
        data-slot="resource-scheduler-corner-label"
        className={cn("wrap-anywhere min-w-0", !isShown && "sr-only")}
      >
        {corner}
      </span>
    </div>
  );
  const column = (unit: ScheduleUnit, index: number, inside: ReactNode, look: string) => {
    const isToday = today !== null && unit.start <= today && today <= unit.end;
    return (
      <div
        key={unit.start}
        role="columnheader"
        aria-colindex={index + 2}
        data-slot="resource-scheduler-head"
        data-today={isToday ? "" : undefined}
        className={cn(
          "min-w-0 border-border border-s first-of-type:border-s-transparent",
          isToday && "font-medium text-foreground",
          look,
        )}
        style={{ gridColumn: index + 1 }}
      >
        <span data-slot="resource-scheduler-head-name" className="sr-only" suppressHydrationWarning>
          {nameOf(unit)}
        </span>
        {inside}
      </div>
    );
  };

  return (
    <div
      role="rowgroup"
      data-slot="resource-scheduler-heads"
      className="sticky top-0 z-20 border-border border-b bg-card text-muted-foreground"
    >
      <div
        {...(isHours ? { role: "row", "aria-rowindex": 1 } : { "aria-hidden": true })}
        data-slot="resource-scheduler-upper"
        className="flex h-8"
      >
        {isHours ? cornerCell(true, false) : cornerCell(false, false)}
        <div data-slot="resource-scheduler-line" className={beside}>
          {isHours
            ? drawn.map((unit, i) =>
                column(
                  unit,
                  window.first + i,
                  <span
                    aria-hidden="true"
                    data-slot="resource-scheduler-head-day"
                    className={cn(stuck, "inline-block max-w-full truncate px-2 pt-2 text-xs")}
                    suppressHydrationWarning
                  >
                    {formatDate(unit.start, {
                      locale,
                      parts: { weekday: "long", day: "numeric", month: "long" },
                    })}
                  </span>,
                  "overflow-clip",
                ),
              )
            : months.map(({ from, to, text }) => (
                <div
                  key={from}
                  data-slot="resource-scheduler-month"
                  className="absolute inset-y-0 overflow-clip border-border border-s first:border-s-transparent"
                  style={placeStyle({ from, to }, axis)}
                >
                  <span
                    data-slot="resource-scheduler-month-name"
                    className={cn(
                      stuck,
                      "inline-block max-w-full truncate px-2 pt-2 font-medium text-foreground text-xs",
                    )}
                    suppressHydrationWarning
                  >
                    {text}
                  </span>
                </div>
              ))}
        </div>
      </div>
      <div
        {...(isHours ? { "aria-hidden": true } : { role: "row", "aria-rowindex": 1 })}
        data-slot="resource-scheduler-lower"
        className={cn("flex", isHours ? "h-7" : "h-12")}
      >
        {cornerCell(!isHours, true)}
        <div data-slot="resource-scheduler-line" className={beside}>
          {isHours
            ? hours
                .filter(({ from }) => from + 60 > view.from && from < view.to)
                .map(({ wall, from }) => (
                  <span
                    key={from}
                    data-slot="resource-scheduler-hour"
                    className="absolute inset-y-0 truncate border-border border-s ps-1.5 text-[0.6875rem] tabular-nums leading-7"
                    style={placeStyle({ from, to: Math.min(size, from + 60) }, axis)}
                  >
                    <bdi suppressHydrationWarning>{shortTime(wall.slice(11), settings)}</bdi>
                  </span>
                ))
            : drawn.map((unit, i) => {
                const { start: first, end: last } = unit;
                const isToday = first <= (today ?? "") && (today ?? "") <= last;
                const isOff = weekend.includes(weekdayOf(first));
                const inside =
                  scale === "week" ? (
                    <span
                      aria-hidden="true"
                      data-slot="resource-scheduler-head-days"
                      className={cn("truncate text-xs tabular-nums", isToday && "text-primary")}
                    >
                      <bdi suppressHydrationWarning>
                        {first === last ? dayOf(first) : `${dayOf(first)}–${dayOf(last)}`}
                      </bdi>
                    </span>
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        data-slot="resource-scheduler-weekday"
                        className={cn(
                          "max-w-full truncate text-[0.6875rem] leading-4",
                          isToday && "text-primary",
                        )}
                        suppressHydrationWarning
                      >
                        {weekday(first, isLong ? "narrow" : "short")}
                      </span>
                      <span
                        aria-hidden="true"
                        data-slot="resource-scheduler-number"
                        className={cn(
                          "grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm tabular-nums leading-none",
                          !isOff && !isToday && "text-foreground",
                          isToday &&
                            "forced-color-adjust-none bg-primary text-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
                        )}
                        suppressHydrationWarning
                      >
                        {dayOf(first)}
                      </span>
                    </>
                  );
                const look = "flex flex-col items-center justify-center";
                return column(unit, window.first + i, inside, look);
              })}
        </div>
      </div>
    </div>
  );
}

/**
 * People or things in rows against a line of days or hours, inside an EventCalendar: who works when,
 * who is away, which room is taken. Its events are the bars, each in the row of its `resourceId`.
 */
export const ResourceScheduler = forwardRef<HTMLDivElement, ResourceSchedulerProps>(
  function ResourceScheduler(
    {
      resources,
      scale = "day",
      span: wantedSpan = SPAN[scale],
      unitWidth: wantedWidth,
      rowHeight = "default",
      startHour: firstHour = 0,
      endHour: lastHour = 24,
      snapMinutes = 15,
      scrollTo = "08:00",
      nights = false,
      background: given = [],
      folded: ownFolded,
      defaultFolded = [],
      onFoldedChange,
      renderTotal,
      renderResource,
      renderDetails,
      empty,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const { date, settings } = useEventCalendar();
    const { locale, timeZone: zone, weekStartsOn } = settings;
    const shown = date ? shownDays(wantedSpan, date, weekStartsOn) : null;
    const around = useEventCalendar(shown?.span);
    const said = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    const words: ResourceSchedulerLabels = { ...english, ...Object.fromEntries(said) };

    // ---- The line of time.

    const startHour = Math.min(23, Math.max(0, Math.trunc(firstHour) || 0));
    const endHour = Math.min(24, Math.max(startHour + 1, Math.trunc(lastHour) || 24));
    const [start, end] = [shown?.start ?? "", shown?.end ?? ""];
    const axis = useMemo(
      () =>
        start ? scheduleAxis({ scale, start, end, zone, weekStartsOn, startHour, endHour }) : null,
      [scale, start, end, zone, weekStartsOn, startHour, endHour],
    );
    const isHours = scale === "hour";
    // The times of a roomy bar need the room of a word.
    const isWide = scale === "day" && rowHeight === "roomy";
    const unit = Math.max(12, wantedWidth ?? (isWide ? 2 * WIDTH.day : WIDTH[scale]));
    const least = isHours ? (LEAST / unit) * 60 : 0;

    // ---- The rows.

    const [folded, setFolded] = useControllableState<readonly string[]>({
      value: ownFolded,
      defaultValue: defaultFolded,
      onValueChange: onFoldedChange,
      name: "folded",
    });
    const all = useMemo(() => scheduleLines(resources, []), [resources]);
    const lines = useMemo(
      () => (folded.length > 0 ? scheduleLines(resources, folded) : all),
      [resources, folded, all],
    );
    const rowOf = useMemo(
      () => new Map(lines.map(({ resource }, index) => [resource.id, index])),
      [lines],
    );
    const { setResources } = around;
    const told = useMemo(
      () => ({ label: words.row, list: scheduleResources(all) }),
      [words.row, all],
    );
    useIsomorphicLayoutEffect(() => setResources(told), [setResources, told]);
    useIsomorphicLayoutEffect(() => () => setResources(null), [setResources]);

    // ---- Moving and drawing.

    const { dragOptions: own } = around;
    const { canDrop, onCommit, onCreate, onPlace } = own;
    const calendar: UseEventCalendarReturn = {
      ...around,
      dragOptions: {
        ...own,
        ...(nights && {
          canDrop: canDrop && ((event, details) => canDrop(nightly(event), details)),
          onCommit: onCommit && ((event, change, more) => onCommit(event, nightly(change), more)),
          onCreate: onCreate && ((change, details) => onCreate(nightly(change), details)),
          onPlace: onPlace && ((item, change, more) => onPlace(item, nightly(change), more)),
        }),
      },
    };
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const scroller = useRef<HTMLDivElement>(null);
    const drag = useEventCalendarDrag(calendar, root, snapMinutes);

    const events = useKept(drag.resting);
    const rows = useMemo(() => {
      const mine = new Map<string, CalendarEvent[]>();
      for (const event of axis ? events : none) {
        const { resourceId } = event;
        if (resourceId === undefined || !mayBeOn(event, start, end)) continue;
        const others = mine.get(resourceId);
        if (others) others.push(event);
        else mine.set(resourceId, [event]);
      }
      // Each when it is first drawn: a thousand people have a thousand bookings in every week.
      const laid = new Map<string, ScheduleRowLayout>();
      return {
        eventsOf: (id: string) => mine.get(id) ?? none,
        layoutOf: (id: string): ScheduleRowLayout => {
          const done = laid.get(id);
          if (done) return done;
          const row = axis
            ? scheduleRow(axis, mine.get(id) ?? none, { nights, least })
            : { bars: [], lanes: 1 };
          laid.set(id, row);
          return row;
        },
      };
    }, [events, axis, start, end, nights, least]);

    // ---- What has the focus, and what is open.

    const [open, setOpen] = useState<string | null>(null);
    /** The focus goes back to it when its panel has closed. */
    const wasOpen = useRef<string | null>(null);
    const [focused, setFocused] = useState<string | null>(null);
    const [spot, setSpot] = useState<{ row: string; day: PlainDate | null }>({
      row: "",
      day: null,
    });
    const activeRow = rowOf.get(spot.row) ?? 0;
    const day = spot.day ?? date ?? "";
    const clamped = axis ? clampDate(day, start, end) : "";
    const activeUnit = axis
      ? Math.max(
          0,
          axis.units.findIndex((one) => clamped <= one.end),
        )
      : 0;
    const held = open ?? focused;
    const heldRow = rowOf.get(calendar.events.find(({ id }) => id === held)?.resourceId ?? "");
    const liftedRow = rowOf.get(drag.lifted?.resourceId ?? "");

    // ---- Which part of the line is drawn, and where the view stands.

    const [seen, setSeen] = useState<{ from: number; to: number } | null>(null);
    /** The days at both edges of the view, and the one in the middle of it. */
    const sight = useRef<{ first: number; middle: number; last: number } | null>(null);
    const measure = () => {
      const box = scroller.current;
      if (!box || !axis) return null;
      const line = box.querySelector("[data-slot=resource-scheduler-line]");
      const corner = box.querySelector<HTMLElement>("[data-slot=resource-scheduler-corner]");
      const width = line?.clientWidth ?? 0;
      const room = box.clientWidth - (corner?.offsetWidth ?? 0);
      return width > 0 && room > 0 ? { box, width, room } : null;
    };
    const look = useStableCallback(() => {
      const now = measure();
      if (!now || !axis) return;
      const length = (axis.size * now.room) / now.width;
      const at = (axis.size * Math.abs(now.box.scrollLeft)) / now.width;
      const [first, middle, last] = [at, at + length / 2, at + length].map((place) =>
        dayAtPlace(axis, place),
      ) as [number, number, number];
      sight.current = { first, middle, last };
      const step = length / 4;
      const from = Math.floor(at / step + 1e-6) * step - step;
      const to = from + length + 3 * step;
      if (seen?.from !== from || seen.to !== to) setSeen({ from, to });
    });
    useResizeObserver(scroller, look);

    const scrollToPlace = (place: number, part: number) => {
      const now = measure();
      if (!now || !axis) return;
      const x = Math.max(0, (place / axis.size) * now.width - part * now.room);
      now.box.scrollLeft = isRtl(now.box) ? -x : x;
    };
    const goToDate = () => {
      if (!axis || !date) return;
      const place = placeOfDay(axis, daysBetween("1970-01-01", date));
      if (place === null) return;
      if (!isHours) {
        // Somebody who looks at the day already keeps the view.
        scrollToPlace(place, place > 0 ? 0.25 : 0);
        return;
      }
      const wall = toWallTime(settings.now ?? Date.now(), zone);
      const isNow = scrollTo === "now" && wall.startsWith(date);
      const minutes = timeToMinutes(
        isNow ? wall.slice(11) : scrollTo === "now" ? "08:00" : scrollTo,
      );
      const at = placeOfDay(axis, daysBetween("1970-01-01", date) + minutes / DAY);
      scrollToPlace(at ?? place, isNow ? 1 / 3 : 0);
    };
    const last = useRef<{ axis: ScheduleAxis; unit: number; date: PlainDate | null } | null>(null);
    useIsomorphicLayoutEffect(() => {
      const before = last.current;
      if (!axis || !measure()) return;
      last.current = { axis, unit, date };
      const isZoomed = before && (before.axis.scale !== axis.scale || before.unit !== unit);
      const kept = sight.current;
      if (isZoomed && kept && before.date === date) {
        // The day in the middle stays there.
        const place = placeOfDay(axis, kept.middle);
        const number = date === null ? 0 : daysBetween("1970-01-01", date);
        const isInSight = number >= Math.floor(kept.first) && number < kept.last;
        if (place !== null) scrollToPlace(place, 0.5);
        else if (isInSight) goToDate();
        else calendar.setDate(addDays("1970-01-01", Math.floor(kept.middle)));
      } else if (!before || before.axis !== axis || before.date !== date) goToDate();
      look();
    }, [axis, unit, date]);

    // ---- The keys.

    const cellAt = (index: number) =>
      root.current?.querySelector<HTMLElement>(
        `[role=row][data-row="${index}"] :is([data-slot=resource-scheduler-fold],[role=gridcell][data-unit="${activeUnit}"])`,
      );
    const isWanted = useRef(false);
    const toRow = useRef<((index: number) => void) | null>(null);
    useIsomorphicLayoutEffect(() => {
      if (!isWanted.current) return;
      isWanted.current = false;
      const cell = cellAt(activeRow);
      cell?.focus({ preventScroll: true });
      cell?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      // Rows on the way that were never drawn may be higher than thought. This waits for them.
      toRow.current?.(activeRow);
    });
    // The row of an event that was put down may be another one now, and the focus was on it.
    useFocusHandover(root, drag.events, () => cellAt(activeRow));

    const now = useNow({ now: settings.now });
    const hint = useId();

    if (!axis || !date) {
      return (
        <div
          ref={ref}
          data-slot="resource-scheduler"
          className={cn("min-h-72", className)}
          {...props}
        />
      );
    }

    const goTo = (row: number, to: PlainDate) => {
      const line = lines[Math.min(Math.max(row, 0), lines.length - 1)];
      if (!line) return;
      if (to < start || to > end) calendar.setDate(to);
      setSpot({ row: line.resource.id, day: to });
      isWanted.current = true;
    };
    const fold = (id: string, isFolded: boolean) =>
      setFolded(isFolded ? [...folded, id] : folded.filter((other) => other !== id));

    const isPlain = (key: KeyboardEvent<HTMLElement>) =>
      !(key.metaKey || key.altKey || key.shiftKey || key.nativeEvent.isComposing) &&
      key.currentTarget.contains(key.target as Node);
    const isForward = (key: KeyboardEvent<HTMLElement>) =>
      key.key === "ArrowDown" ||
      key.key === (isRtl(key.currentTarget) ? "ArrowLeft" : "ArrowRight");

    const lineAt = lines[activeRow];
    const current = axis.units[activeUnit];
    /** The events of the cell with the focus, from the first lane to the last. */
    const stops = () => {
      const { bars } = rows.layoutOf(lineAt?.resource.id ?? "");
      const row = root.current?.querySelector(`[role=row][data-row="${activeRow}"]`);
      const drawn = [...(row?.querySelectorAll<HTMLElement>("[data-event-id]") ?? [])];
      return bars
        .filter(({ from, to }) => current && to > current.from && from < current.to)
        .flatMap(({ event }) => drawn.find(({ dataset }) => dataset.eventId === event.id) ?? []);
    };
    /** From one event to the next, and back to the cell. */
    const onEventKey = (key: KeyboardEvent<HTMLElement>) => {
      if (key.key === "Escape") cellAt(activeRow)?.focus();
      else if (key.key.startsWith("Arrow")) {
        const found = stops();
        const at = found.indexOf(key.target as HTMLElement);
        if (at < 0) return;
        found[at + (isForward(key) ? 1 : -1)]?.focus();
      } else return;
      key.preventDefault();
      // It ends this, and not the dialog around it.
      key.stopPropagation();
    };
    const create = () => {
      const minute = Math.max(startHour * 60, Math.min(9 * 60, endHour * 60 - 60));
      // A day on which the clocks change has two.
      const isAt = ({ startMinute = 0, endMinute = 0 }: ScheduleSlot) =>
        startMinute <= minute && minute < endMinute;
      const found = current?.slots.find(isAt) ?? current?.slots[0];
      if (!found || !lineAt || lineAt.count !== null) return;
      const { date, startMinute, endMinute, offset } = found;
      drag.startCreate(
        {
          ...{ date, startMinute, endMinute, offset, resourceId: lineAt.resource.id },
          ...(isHours && { orientation: "horizontal" }),
        },
        isHours ? minute : undefined,
      );
    };
    /** As many rows as are in sight. */
    const page = () => {
      const box = scroller.current;
      const heads = box?.querySelector("[data-slot=resource-scheduler-heads]")?.clientHeight ?? 0;
      const height =
        cellAt(activeRow)?.closest("[role=row]")?.clientHeight || heightOf(rowHeight, 1);
      return Math.max(1, Math.floor(((box?.clientHeight ?? 0) - heads) / height) - 1);
    };
    const onKeyDown = (key: KeyboardEvent<HTMLElement>) => {
      if (!isPlain(key)) return;
      const { onCreate } = calendar.dragOptions;
      const target = key.target as HTMLElement;
      const isFold = target.dataset.slot === "resource-scheduler-fold";
      if (target.dataset.eventId && !key.ctrlKey) {
        onEventKey(key);
        if (key.defaultPrevented) return;
      }
      if (onCreate && !key.ctrlKey && matchesHotkey(key, "c")) {
        key.preventDefault();
        create();
        return;
      }
      if (!isFold && target.getAttribute("role") !== "gridcell") return;
      const { units } = axis;
      const at = (index: number) =>
        units[Math.min(Math.max(index, 0), units.length - 1)]?.start ?? clamped;
      if (key.ctrlKey) {
        if (key.key === "Home") goTo(0, at(0));
        else if (key.key === "End") goTo(lines.length - 1, at(units.length));
        else return;
      } else if (key.key === "ArrowUp" || key.key === "ArrowDown") {
        const row = activeRow + (key.key === "ArrowDown" ? 1 : -1);
        if (row >= 0 && row < lines.length) goTo(row, clamped);
      } else if (key.key === "PageUp" || key.key === "PageDown") {
        goTo(activeRow + (key.key === "PageDown" ? page() : -page()), clamped);
      } else if (isFold) {
        if (!key.key.startsWith("Arrow")) return;
        const id = lineAt?.resource.id ?? "";
        const isFolded = folded.includes(id);
        if (isForward(key) === isFolded) fold(id, !isFolded);
      } else if (key.key === "ArrowLeft" || key.key === "ArrowRight") {
        const next = activeUnit + (isForward(key) ? 1 : -1);
        // Past the last one the calendar goes on, as in a month.
        goTo(
          activeRow,
          next < 0 ? addDays(start, -1) : next >= units.length ? addDays(end, 1) : at(next),
        );
      } else if (key.key === "Home") goTo(activeRow, at(0));
      else if (key.key === "End") goTo(activeRow, at(units.length));
      else if (key.key === "Enter" || key.key === " ") {
        const [first] = stops();
        if (first) first.focus();
        else if (onCreate) create();
      } else return;
      key.preventDefault();
    };

    const onFocus = ({ target }: FocusEvent<HTMLElement>) => {
      const id = target.dataset.eventId ?? null;
      if (id !== focused) setFocused(id);
      const row = lines[Number(target.closest<HTMLElement>("[data-row]")?.dataset.row)];
      if (!row) return;
      const to = target.dataset.unit ? axis.units[Number(target.dataset.unit)]?.start : undefined;
      const isHere = row.resource.id === lineAt?.resource.id;
      if (isHere && (id ? stops().includes(target) : !to || to === current?.start)) return;
      const begin = target.closest<HTMLElement>("[data-unit]")?.dataset.unit;
      const next = to ?? (begin ? axis.units[Number(begin)]?.start : undefined) ?? clamped;
      setSpot({ row: row.resource.id, day: next });
    };

    // ---- What lies behind the events.

    const background = given.flatMap((one, i) => {
      const { start: since, end: until } = one;
      const event = { id: `${i}`, title: "", start: since, end: until };
      const bar = scheduleBar(axis, event, { exact: true });
      return bar ? [{ ...one, key: `${i}`, bar }] : [];
    });
    const forAll = background.filter(({ resourceId }) => resourceId === undefined);
    const legend = forAll.filter(({ label }) => label);
    const named = new Map<ScheduleUnit, string>();
    const nameOf = (one: ScheduleUnit) => {
      const known = named.get(one);
      if (known) return known;
      const parts = { weekday: "long", day: "numeric", month: "long" } as const;
      const text =
        scale === "week"
          ? formatDateRange({ start: one.start, end: one.end }, { locale, dateStyle: "long" })
          : formatDate(one.start, { locale, parts });
      const { today } = calendar;
      const isToday = today !== null && one.start <= today && today <= one.end;
      const name = isToday && scale !== "week" ? words.today(text) : text;
      named.set(one, name);
      return name;
    };

    const { lifted } = drag;
    const over = lifted && scheduleBar(axis, lifted, { nights, least });
    const reach = over && unitsAt(axis, over);
    const wallNow = now === null ? "" : toWallTime(now, zone);
    const isNowShown = wallNow.slice(0, 10) >= start && wallNow.slice(0, 10) <= end;
    const minuteNow = isNowShown ? timeToMinutes(wallNow.slice(11)) : 0;
    const nowPlace =
      now === null || !isNowShown || (isHours && !isInHours(minuteNow, startHour, endHour))
        ? null
        : isHours
          ? placeOfMoment(axis, now)
          : daysBetween(start, wallNow.slice(0, 10)) + minuteNow / DAY;
    const scheduler: Scheduler = {
      ...{ calendar, drag, axis, words, rowHeight, held, nameOf, background },
      ...{ rows, folded, fold, renderTotal, renderResource },
      options: { nights, least },
      view: seen ?? { from: 0, to: axis.units[isHours ? 1 : FIRST - 1]?.to ?? axis.size },
      extra: reach && {
        first: Math.max(0, reach.first - 2),
        last: Math.min(axis.units.length - 1, reach.last + (scale === "day" ? 8 : 2)),
      },
      behind: (one, resourceId) =>
        background.flatMap(({ bar, label, resourceId: whose }) =>
          label &&
          (whose === undefined || whose === resourceId) &&
          bar.to > one.from &&
          bar.from < one.to
            ? [label]
            : [],
        ),
      press: ({ id }) => {
        wasOpen.current = id;
        setOpen(id);
      },
    };
    const barOf = (id: string | null) =>
      [...(root.current?.querySelectorAll<HTMLElement>("[data-event-id]") ?? [])].find(
        ({ dataset }) => dataset.eventId === id,
      ) ?? null;
    const close = () => setOpen(null);
    const opened = calendar.events.find(({ id }) => id === open) ?? null;
    // Somebody else has deleted it.
    if (open !== null && !opened) close();
    const isSkeleton = lines.length === 0 && calendar.loading;
    const sizes = new Set(axis.units.map(({ from, to }) => to - from));
    const columns =
      sizes.size > 1
        ? axis.units.map(({ from, to }) => `minmax(0,${to - from}fr)`).join(" ")
        : `repeat(${axis.units.length},minmax(0,1fr))`;
    const steps = isHours ? axis.size / 60 : scale === "week" ? axis.size / 7 : axis.size;

    return (
      <div
        ref={ref}
        data-slot="resource-scheduler"
        data-scale={scale}
        className={cn("@container/resource-scheduler relative flex min-w-0 flex-col", className)}
        {...mergeProps<"div">(drag.rootProps, props)}
      >
        <div
          ref={scroller}
          role="grid"
          aria-label={calendar.title}
          aria-describedby={hint}
          aria-rowcount={lines.length + 1}
          aria-colcount={axis.units.length + 1}
          data-slot="resource-scheduler-grid"
          onScroll={look}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
          className={cn(
            "relative max-h-(--glowyx-resource-scheduler-height,min(40rem,85dvh)) scroll-ps-(--glowyx-resource-scheduler-side) scroll-pt-21 overflow-auto overscroll-x-contain print:max-h-none",
            legend.length === 0 && "rounded-b-xl",
            "[--glowyx-resource-scheduler-side:var(--glowyx-resource-scheduler-names,13rem)] @max-[40rem]/resource-scheduler:[--glowyx-resource-scheduler-side:0px]",
          )}
          style={
            {
              "--glowyx-resource-scheduler-bar": `${BAR[rowHeight]}rem`,
              "--glowyx-resource-scheduler-columns": columns,
            } as CSSProperties
          }
          suppressHydrationWarning
        >
          <div
            data-slot="resource-scheduler-plane"
            className="relative"
            style={{
              minWidth: `calc(var(--glowyx-resource-scheduler-side) + ${(steps * unit) / 16}rem)`,
            }}
          >
            <Heads scheduler={scheduler} corner={words.resources} />
            <div data-slot="resource-scheduler-body" className="relative">
              <div aria-hidden="true" data-slot="resource-scheduler-ground" className={layer}>
                {forAll.map(({ key, bar, tone = "default" }) => (
                  <div
                    key={key}
                    data-slot="resource-scheduler-special"
                    className={cn(
                      "absolute inset-y-0 bg-(--glowyx-tone)/12 [print-color-adjust:exact] forced-colors:border-[CanvasText] forced-colors:border-x forced-colors:border-dashed",
                      toneRing[tone],
                    )}
                    style={placeStyle(bar, axis)}
                  />
                ))}
              </div>
              <Rows
                {...{ scheduler, lines, scroller, activeRow, activeUnit }}
                onReady={(scroll) => {
                  toRow.current = scroll;
                }}
                keep={[activeRow, heldRow, liftedRow].filter((index) => index !== undefined)}
              >
                {lines.length === 0 && !isSkeleton && (
                  <div role="row" aria-rowindex={2} data-slot="resource-scheduler-empty">
                    <div
                      role="gridcell"
                      aria-colspan={axis.units.length + 1}
                      data-slot="resource-scheduler-empty-text"
                      className="sticky start-0 w-[calc(100cqi-1rem)] text-balance px-4 py-12 text-center text-muted-foreground text-sm"
                    >
                      {empty ?? words.empty}
                    </div>
                  </div>
                )}
                {isSkeleton &&
                  [55, 40, 65, 50].map((width, i) => (
                    <div
                      key={width}
                      aria-hidden="true"
                      data-slot="resource-scheduler-skeleton"
                      className="flex items-center gap-3 border-border border-b px-3 py-2.5"
                    >
                      <Skeleton className="h-4 w-32 shrink-0" />
                      <Skeleton
                        className="h-7 w-(--glowyx-resource-scheduler-bone)"
                        style={
                          {
                            "--glowyx-resource-scheduler-bone": `${width}%`,
                            marginInlineStart: `${i * 5}%`,
                          } as CSSProperties
                        }
                      />
                    </div>
                  ))}
              </Rows>
              {nowPlace !== null && lines.length > 0 && (
                <div
                  aria-hidden="true"
                  data-slot="resource-scheduler-now"
                  className={cn(layer, "z-[2]")}
                >
                  <div
                    data-slot="resource-scheduler-now-line"
                    className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-destructive rtl:translate-x-1/2 forced-colors:bg-[Highlight]"
                    style={{ insetInlineStart: percent(nowPlace, axis) }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        {legend.length > 0 && (
          <ul
            aria-label={words.background}
            data-slot="resource-scheduler-legend"
            className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 border-border border-t px-3 py-2 text-muted-foreground text-xs"
          >
            {legend.map(({ key, bar, label, tone = "default" }) => {
              const { startDate, endDate } = eventSpan(bar.event, zone);
              const parts = { day: "numeric", month: "short" } as const;
              const when =
                startDate === endDate
                  ? formatDate(startDate, { locale, parts })
                  : formatDateRange({ start: startDate, end: endDate }, { locale, parts });
              return (
                <li
                  key={key}
                  data-slot="resource-scheduler-legend-item"
                  className="flex min-w-0 items-baseline gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    data-slot="resource-scheduler-legend-tone"
                    className={cn(
                      "size-2.5 shrink-0 rounded-[3px] border border-(--glowyx-tone)/60 bg-(--glowyx-tone)/20 [print-color-adjust:exact] forced-colors:forced-color-adjust-none",
                      toneRing[tone],
                    )}
                  />
                  <span
                    data-slot="resource-scheduler-legend-text"
                    className="wrap-anywhere min-w-0"
                  >
                    <bdi suppressHydrationWarning>{when}</bdi>{" "}
                    <span data-slot="resource-scheduler-legend-label" className="text-foreground">
                      {label}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <span hidden id={hint} data-slot="resource-scheduler-hint">
          {words.hint(calendar.dragOptions.onCreate !== undefined)}
        </span>
        {drag.region}
        <ResourceSchedulerPanel
          event={opened}
          calendar={calendar}
          resources={told}
          labels={words}
          anchor={() => barOf(wasOpen.current)}
          home={() => cellAt(activeRow) ?? null}
          onDone={close}
        >
          {opened && renderDetails?.(opened, { close })}
        </ResourceSchedulerPanel>
      </div>
    );
  },
);
