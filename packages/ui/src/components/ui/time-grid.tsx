// biome-ignore-all lint/a11y/useSemanticElements: a table's rows can't stand below each other in columns, and items reach over many of them
// biome-ignore-all lint/a11y/useFocusableInteractive: useGridCells gives the slots their tabindex, and rows and heads need none
"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  type UIEvent,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import {
  type CellPosition,
  type CellRange,
  type GridCellsCellProps,
  type UseGridCellsReturn,
  useGridCells,
} from "../../hooks/use-grid-cells.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { useResizeObserver } from "../../hooks/use-resize-observer.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { HoursSpan, WeeklyHours } from "../../lib/availability-utils.js";
import { formatDate, formatTimeOfDay, type HourCycle, hourCycleOf } from "../../lib/date-format.js";
import {
  minutesToTime,
  type PlainDate,
  type PlainTime,
  timeToMinutes,
} from "../../lib/date-utils.js";
import {
  clockChangeOn,
  closedSpans,
  type DayClockChange,
  gridSpan,
  type MinuteSpan,
  slotLength,
  slotStarts,
} from "../../lib/time-grid-rows.js";
import {
  type InstantLike,
  localTimeZone,
  type TimeZoneId,
  timeZoneLabel,
  toWallTime,
} from "../../lib/time-zone.js";

/** When somebody is there: the same spans every day, or those of each weekday, 0 for Sunday. */
export type TimeGridHours = readonly HoursSpan[] | WeeklyHours["week"];

/** A column: a day, or a person or a room on a day. */
export interface TimeGridColumnData {
  /** Its own in the grid. For a week, its date will do. */
  id: string;
  /** Leave it out for a day of any week: then `label` names it, and there is no today. */
  date?: PlainDate | undefined;
  /** The name of the person or the room. Without it the day stands above the column. */
  label?: string | undefined;
  /** Its own hours, in place of the grid's. */
  businessHours?: TimeGridHours | undefined;
  /** For you: whose column it is, when a person has several days. */
  resourceId?: string | undefined;
}

/** Something at a time of the day. What `layoutDayEvents` gives has this form. */
export interface TimeGridItem {
  /** Its own in the column. Default: that of `event`. */
  id?: string | undefined;
  event?: { id: string } | undefined;
  /** Minutes from midnight to its upper edge. */
  top: number;
  /** Its height in minutes. */
  height: number;
  /** Of the items side by side, where it begins, from 0. Default `0`. */
  column?: number | undefined;
  /** How many stand side by side there. Default `1`. */
  columns?: number | undefined;
  /** How many of their places it takes. Default `1`. */
  span?: number | undefined;
}

/** Something that goes over whole days. The lanes of `layoutWeekEvents` have this form. */
export interface TimeGridBar {
  id?: string | undefined;
  event?: { id: string } | undefined;
  /** The column it begins in, from 0. */
  column: number;
  /** How many columns it takes. */
  span: number;
}

export interface TimeGridItemPlace {
  /**
   * All of it is before the first hour or after the last. It then has a strip of 24 px at that end:
   * write its time first.
   */
  outside: "before" | "after" | undefined;
}

/** Where on the wall clock a pointer is. */
export interface TimeGridPoint {
  columnId: string;
  /** Minutes since midnight, not rounded to a slot. */
  minutes: number;
}

export interface TimeGridPickDetails {
  event: Event;
  /** The slot, or the first of several, to anchor a popover at. */
  element: HTMLElement;
}

export interface TimeGridLabels {
  /** The row above the hours. "All day". */
  allDay: string;
  /** The name of a slot, from its day and its time. "Thursday 24 December, 14:30". */
  slot: (day: string, time: string) => string;
  /** The name of today's column. */
  today: (day: string) => string;
  /** The name of a slot that doesn't exist on that day. */
  missing: (slot: string) => string;
  /** The name of a slot that comes twice, with the two offsets of the clock. */
  repeated: (slot: string, first: string, second: string) => string;
  /** On what is being marked. "09:00 – 10:30". */
  range: (start: string, end: string) => string;
}

const defaultLabels: TimeGridLabels = {
  allDay: "All day",
  slot: (day, time) => `${day}, ${time}`,
  today: (day) => `${day}, today`,
  missing: (slot) => `${slot}, doesn’t exist, as the clocks go forward`,
  repeated: (slot, first, second) => `${slot}, comes twice, in ${first} and ${second}`,
  range: (start, end) => `${start} – ${end}`,
};

const heights = { compact: 32, default: 48, roomy: 72 };

/** What stays free of items at the end of a column, so that a slot with an item can still be pressed. */
const FREE = "0.5rem";
const HOUR = "var(--glowyx-time-grid-hour)";
const rem = (px: number) => `${px / 16}rem`;
const heightOf = (minutes: number) => `calc(${HOUR} * ${minutes / 60})`;

interface TimeGridContextValue {
  columns: readonly TimeGridColumnData[];
  /** The hours in minutes. */
  start: number;
  end: number;
  slot: number;
  hourHeight: number;
  rows: readonly number[];
  /** The time on the wall, or `null` while it isn't known. */
  now: string | null;
  zone: TimeZoneId | null;
  locale: Intl.LocalesArgument;
  labels: TimeGridLabels;
  /** The name of each column. */
  names: readonly string[];
  /** The time of each row. */
  times: readonly string[];
  formatTime: (minutes: number) => string;
  changes: readonly (DayClockChange | null)[];
  businessHours: TimeGridHours | undefined;
  cellProps: UseGridCellsReturn["cellProps"];
  canPick: boolean;
  mark: { columnId: string; from: number; to: number } | null;
  marked: CellRange | null;
  setHasAllDay: (has: boolean) => void;
  root: RefObject<HTMLDivElement | null>;
}

const TimeGridContext = createContext<TimeGridContextValue | null>(null);

function useGrid(part: string): TimeGridContextValue {
  const context = useContext(TimeGridContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must be inside a TimeGrid.`);
  return context;
}

export interface UseTimeGridReturn {
  columns: readonly TimeGridColumnData[];
  /** The first minute of the grid, since midnight. */
  startMinute: number;
  /** The minute it ends at. */
  endMinute: number;
  /** How long a slot is, after slots that were too low have been joined. */
  slotMinutes: number;
  /** The height of an hour in px, at a root font size of 16 px. */
  hourHeight: number;
  /** The column and the time under a point of the window, for dragging. `null` beside the columns. */
  pointAt: (clientX: number, clientY: number) => TimeGridPoint | null;
}

/** The measures of the TimeGrid around it, for items that can be moved. */
export function useTimeGrid(): UseTimeGridReturn {
  const { columns, start, end, slot, hourHeight, root } = useGrid("useTimeGrid");
  return {
    columns,
    startMinute: start,
    endMinute: end,
    slotMinutes: slot,
    hourHeight,
    pointAt: (clientX, clientY) => {
      const all = root.current?.querySelectorAll<HTMLElement>("[data-slot=time-grid-column]");
      for (const column of all ?? []) {
        const { left, right } = column.getBoundingClientRect();
        const body = column.querySelector("[data-slot=time-grid-slots]");
        if (!body || clientX < left || clientX >= right) continue;
        const { top, height } = body.getBoundingClientRect();
        const part = height > 0 ? Math.min(1, Math.max(0, (clientY - top) / height)) : 0;
        return { columnId: column.dataset.columnId ?? "", minutes: start + part * (end - start) };
      }
      return null;
    },
  };
}

export interface TimeGridOwnProps {
  /** The columns, in order: the days of a week, or people on a day. */
  columns: readonly TimeGridColumnData[];
  /** The first hour, 0 to 23. Default `0`. */
  startHour?: number | undefined;
  /** The hour it ends at, up to 24. Default `24`. */
  endHour?: number | undefined;
  /** How high an hour is: 32, 48 or 72 px, or a number of px. It grows with the text size. Default `"default"`. */
  hourHeight?: "compact" | "default" | "roomy" | number | undefined;
  /** How long a slot is. Slots that would be lower than 24 px are joined. Default `30`. */
  slotMinutes?: number | undefined;
  /** Where it is scrolled to when it is first there: a time, or `"now"`. Never again after that. Default `"08:00"`. */
  scrollTo?: PlainTime | "now" | undefined;
  /** When somebody is there. The rest of the day is shaded. */
  businessHours?: TimeGridHours | undefined;
  /** The zone whose clock the hours are. It decides what is today, and which hours are missing. Default: the reader's own. */
  timeZone?: TimeZoneId | undefined;
  /** The time on the server, for its HTML. It counts only with a `timeZone`. */
  now?: InstantLike | undefined;
  /** How many columns are in sight; the others are reached by scrolling. Default: all, three below 40rem of its own width, and one below 25rem. */
  visibleColumns?: number | undefined;
  /** The least width of a column in px. Default `72`. */
  minColumnWidth?: number | undefined;
  /** Runs when another number of columns is in sight, and once at the start. */
  onVisibleColumnsChange?: ((count: number) => void) | undefined;
  /** Runs when a slot is pressed, with the minutes since midnight at which it begins. */
  onSlotPress?:
    | ((columnId: string, minutes: number, details: TimeGridPickDetails) => void)
    | undefined;
  /** Runs when somebody has marked several slots of a column, by dragging or with Shift and the arrow keys. */
  onSlotRange?:
    | ((columnId: string, from: number, to: number, details: TimeGridPickDetails) => void)
    | undefined;
  /** A time to show as marked, such as the one a form is open for. */
  selected?: { columnId: string; from: number; to: number } | null | undefined;
  /** What stands beside each full hour. Default: the hour. */
  renderHour?: ((minutes: number) => ReactNode) | undefined;
  /** Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** The language of days and times. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words for the names of slots and rows. */
  labels?: Partial<TimeGridLabels> | undefined;
  /** TimeGridHeader, a TimeGridColumn for each column, and TimeGridNow. */
  children?: ReactNode | undefined;
}

export type TimeGridProps = TimeGridOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof TimeGridOwnProps>;

/** Whose slot something is in, and whether it is an item there. */
function slotOf(target: EventTarget | null): HTMLElement | null {
  const element = target as Element | null;
  if (element?.closest("[data-slot=time-grid-item]")) return null;
  return element?.closest<HTMLElement>("[data-slot=time-grid-slot]") ?? null;
}

const isOff = (cell: HTMLElement) => cell.getAttribute("aria-disabled") === "true";
const isOneSlot = ({ start, end }: CellRange) => start.row === end.row;

// Each row of the grid has the same tracks: the hours, and the columns.
const tracks =
  "grid grid-cols-[var(--glowyx-time-grid-gutter,3.5rem)_repeat(var(--glowyx-time-grid-columns),minmax(0,1fr))]";

/**
 * Days or people beside each other, against the hours. It draws the ground and the slots, and lays
 * items where they belong; what an item is, you draw. `aria-label` names the grid.
 */
export const TimeGrid = forwardRef<HTMLDivElement, TimeGridProps>(function TimeGrid(
  {
    columns,
    startHour = 0,
    endHour = 24,
    hourHeight: wantedHeight = "default",
    slotMinutes = 30,
    scrollTo = "08:00",
    businessHours,
    timeZone,
    now: serverNow,
    visibleColumns,
    minColumnWidth = 72,
    onVisibleColumnsChange,
    onSlotPress,
    onSlotRange,
    selected,
    renderHour,
    hourCycle,
    locale: ownLocale,
    labels: ownLabels,
    className,
    style,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(ownLocale);
  const hydrated = useHydrated();
  const labels = { ...defaultLabels, ...ownLabels };
  const hourHeight = typeof wantedHeight === "number" ? wantedHeight : heights[wantedHeight];
  const { start, end } = gridSpan(startHour, endHour);
  const slot = slotLength(slotMinutes, hourHeight);
  const rows = useMemo(() => slotStarts({ start, end }, slot), [start, end, slot]);

  // A server's own zone isn't the reader's.
  const zone = timeZone ?? (hydrated ? localTimeZone() : null);
  const instant = useNow({ now: serverNow });
  const now = instant === null || zone === null ? null : toWallTime(instant, zone);

  const days = columns.map(({ date }) => date ?? "").join();
  const changes = useMemo(
    () => days.split(",").map((date) => (date && zone ? clockChangeOn(date, zone) : null)),
    [days, zone],
  );
  const names = columns.map(({ date, label }) => {
    if (!date) return label ?? "";
    const day = formatDate(date, {
      locale,
      parts: { weekday: "long", day: "numeric", month: "long" },
    });
    const name = label ? labels.slot(label, day) : day;
    return now?.startsWith(date) ? labels.today(name) : name;
  });
  const formatTime = (minutes: number) =>
    formatTimeOfDay(minutesToTime(minutes), { locale, hourCycle });
  // Each column names its slots, so a week would write each time seven times.
  const times = rows.map(formatTime);
  const isTwelve = (hourCycle ?? hourCycleOf(locale)) === 12;
  const formatHour = (minutes: number) =>
    isTwelve
      ? formatDate(`1970-01-01T${minutesToTime(minutes)}`, {
          locale,
          hourCycle: 12,
          parts: { hour: "numeric" },
        })
      : formatTime(minutes);

  // ---- Picking slots.

  const rowAt = (minutes: number) =>
    Math.max(0, Math.min(rows.length - 1, Math.floor((minutes - start) / slot)));
  const [hasAllDay, setHasAllDay] = useState(false);
  const [active, setActive] = useState<CellPosition>(() => ({
    row: rowAt(scrollTo === "now" ? 0 : timeToMinutes(scrollTo)),
    column: 0,
  }));
  const [range, setRange] = useState<CellRange | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  /** What was marked last, also before it is drawn, and the column a drag began in. */
  const held = useRef<{ range: CellRange | null; column: number | null }>({
    range: null,
    column: null,
  });
  const mark = (next: CellRange | null) => {
    held.current.range = next;
    setRange(next);
  };

  const canPick = Boolean(onSlotPress || onSlotRange);
  const grid = useGridCells({
    rowCount: rows.length,
    columnCount: columns.length,
    headerRow: hasAllDay,
    selection: onSlotRange ? "range" : onSlotPress ? "cell" : "none",
    pageRows: Math.max(1, Math.round(180 / slot)),
    active,
    onActiveChange: (next) => {
      const { column, range: last } = held.current;
      setActive(column === null ? next : { row: next.row, column });
      // From one day to the next it isn't a length of time any more.
      if (column === null && last && last.start.column !== next.column) mark(null);
    },
    range,
    onRangeChange: (next) => {
      if (!next) return mark(null);
      const isSingle = isOneSlot(next) && next.start.column === next.end.column;
      // Ctrl+A means all columns, and a length of time has one: the column somebody is in.
      const own = held.current.range?.start.column ?? Math.min(active.column, columns.length - 1);
      const column = held.current.column ?? (isSingle ? next.start.column : own);
      mark({ start: { row: next.start.row, column }, end: { row: next.end.row, column } });
    },
  });

  const minutesIn = (cells: CellRange) => {
    const change = changes[cells.start.column];
    let from = rows[cells.start.row] ?? start;
    let to = Math.min(end, (rows[cells.end.row] ?? start) + slot);
    if (change?.kind === "missing") {
      if (from >= change.start && from < change.end) from = change.end;
      if (to > change.start && to <= change.end) to = change.start;
    }
    return { from, to };
  };
  const cellAt = ({ row, column }: CellPosition) =>
    root.current?.querySelector<HTMLElement>(`[data-grid-cell="${row}:${column}"]`);

  /** Hands on what is marked, or the slot when it is one. */
  const pick = useStableCallback((event: Event, cells: CellRange) => {
    const column = columns[cells.start.column];
    const element = cellAt(cells.start);
    mark(null);
    if (!column || !element) return;
    const { from, to } = minutesIn(cells);
    if (to <= from) return;
    if (isOneSlot(cells)) onSlotPress?.(column.id, from, { event, element });
    else onSlotRange?.(column.id, from, to, { event, element });
  });

  function onMouseDown(event: MouseEvent<HTMLElement>) {
    const slotUnder = slotOf(event.target);
    if (!slotUnder || !canPick) return;
    if (event.button !== 0 || isOff(slotUnder)) return;
    const page = slotUnder.ownerDocument;
    const view = page.defaultView ?? window;
    held.current.column = Number(slotUnder.dataset.gridCell?.split(":")[1]);
    setIsDragging(true);
    grid.gridProps.onMouseDown?.(event);
    const stop = () => {
      page.removeEventListener("mouseup", onUp);
      page.removeEventListener("mousemove", onMove);
      view.removeEventListener("keydown", onKey, true);
      held.current.column = null;
      setIsDragging(false);
    };
    const onUp = (up: globalThis.MouseEvent) => {
      const cells = held.current.range;
      stop();
      // Let go somewhere else, one slot wasn't meant.
      if (cells && (!isOneSlot(cells) || slotOf(up.target) === slotUnder)) pick(up, cells);
      else mark(null);
    };
    // The button was let go outside the window.
    const onMove = (move: globalThis.MouseEvent) => {
      if (move.buttons > 0) return;
      stop();
      mark(null);
    };
    const onKey = (key: globalThis.KeyboardEvent) => {
      if (key.key !== "Escape" || key.isComposing) return;
      key.preventDefault();
      // It ends the drag, not the dialog around it.
      key.stopPropagation();
      stop();
      mark(null);
      // useGridCells would follow the pointer until the button comes up. This tells it that it is over.
      page.dispatchEvent(new Event("pointercancel"));
    };
    page.addEventListener("mouseup", onUp);
    page.addEventListener("mousemove", onMove);
    view.addEventListener("keydown", onKey, true);
  }

  function onClick(event: MouseEvent<HTMLElement>) {
    // Without a pointer: a screen reader presses it so.
    const cell = event.detail === 0 ? slotOf(event.target) : null;
    if (cell) pressCell(event.nativeEvent, cell);
  }
  /** What is marked round a slot, or the slot. */
  function cellsAt(cell: HTMLElement): CellRange {
    const [row = 0, column = 0] = (cell.dataset.gridCell ?? "").split(":").map(Number);
    const last = held.current.range;
    const isIn = last?.start.column === column && row >= last.start.row && row <= last.end.row;
    return isIn ? last : { start: { row, column }, end: { row, column } };
  }
  function pressCell(event: Event, cell: HTMLElement) {
    if (canPick) pick(event, cellsAt(cell));
  }
  // Before the grid and the item: a slot with an item hands the focus on to it, and what is marked
  // may end there.
  function onKeyDownCapture(event: KeyboardEvent<HTMLElement>) {
    const { target, key } = event;
    const cell = (target as Element).closest<HTMLElement>("[data-slot=time-grid-slot]");
    const isPressable = target === cell || (target as Element).matches("button, a[href]");
    const isAsked =
      (key === "Enter" && event.shiftKey) ||
      ((key === "Enter" || key === " ") && cell !== null && !isOneSlot(cellsAt(cell)));
    if (!canPick || !cell || !isPressable || !isAsked || event.nativeEvent.isComposing) {
      grid.gridProps.onKeyDownCapture?.(event);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) pressCell(event.nativeEvent, cell);
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    grid.gridProps.onKeyDown?.(event);
    const cell = event.target as HTMLElement;
    if (event.defaultPrevented || cell.dataset.slot !== "time-grid-slot") return;
    if ((event.key !== "Enter" && event.key !== " ") || event.nativeEvent.isComposing) return;
    // Also where nothing can be picked: Space would scroll away from the slot.
    event.preventDefault();
    if (!event.repeat) pressCell(event.nativeEvent, cell);
  }

  // ---- Its own size, and where it starts.

  const root = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRefs(root, ref);
  const scroller = useRef<HTMLDivElement>(null);
  /** What was seen last: the first column in sight, how many are, and how wide they are. */
  const seen = useRef({ hasStarted: false, first: 0, count: 0, width: 0 });
  // All in the measures of the layout: a dialog that opens may still be drawn smaller.
  const goToStart = useStableCallback(() => {
    const box = scroller.current;
    const all = columnsIn(box);
    const time = toWallTime(Date.now(), timeZone ?? localTimeZone());
    const today = columns.findIndex(({ date }) => date !== undefined && time.startsWith(date));
    const isNow = scrollTo === "now";
    const minutes = isNow ? timeToMinutes(time.slice(11)) : timeToMinutes(scrollTo);
    const first = Math.max(0, today);
    setActive({ row: rowAt(minutes), column: first });
    const body = all[0]?.querySelector<HTMLElement>("[data-slot=time-grid-slots]");
    if (!box || !body?.offsetHeight) return;
    seen.current = { ...seen.current, hasStarted: true, first };
    const part = (Math.min(Math.max(minutes, start), end) - start) / (end - start);
    // A strip for what is earlier lies above the first hour.
    const place = part > 0 ? body.offsetTop + part * body.offsetHeight : 0;
    box.scrollTop = place > 0 && isNow ? place - box.clientHeight / 3 : place;
    box.scrollLeft = leftOf(all, first);
  });
  useIsomorphicLayoutEffect(() => {
    if (!seen.current.hasStarted) goToStart();
  }, [goToStart]);

  // The CSS decides how many there is room for, so that it is right before any script runs.
  const fit = useStableCallback(() => {
    const box = scroller.current;
    const all = columnsIn(box);
    const width = all[0]?.offsetWidth ?? 0;
    if (!box || width === 0) return;
    // Until now it was in something closed, where nothing scrolls.
    if (!seen.current.hasStarted) goToStart();
    const last = seen.current;
    // The same column stays the first one, such as when a phone is turned.
    if (last.width !== width) box.scrollLeft = leftOf(all, last.first);
    last.width = width;
    const gutter = box.querySelector<HTMLElement>("[data-slot=time-grid-hours]")?.offsetWidth ?? 0;
    const count = Math.round((box.clientWidth - gutter) / width);
    const next = Math.max(1, Math.min(columns.length, count));
    if (last.count === next) return;
    last.count = next;
    onVisibleColumnsChange?.(next);
  });
  function onScroll({ currentTarget: box }: UIEvent<HTMLElement>) {
    const { width } = seen.current;
    const column = box.querySelector<HTMLElement>("[data-slot=time-grid-column]");
    // In a wider box the browser has moved it already, and `fit` puts it right.
    if (width === 0 || column?.offsetWidth !== width) return;
    seen.current.first = Math.round(Math.abs(box.scrollLeft) / width);
  }
  useResizeObserver(scroller as RefObject<Element | null>, fit, { box: "content-box" });
  // Other columns may leave the box as wide as it was, and no observer tells.
  useEffect(fit);

  const isMarking = range !== null && (isDragging || !isOneSlot(range));
  const count = Math.max(1, columns.length);
  const least = `calc(var(--glowyx-time-grid-gutter,3.5rem) + ${count} * ${rem(minColumnWidth)})`;
  const hours: number[] = [];
  for (let at = start; at < end; at = (Math.floor(at / 60) + 1) * 60) hours.push(at);

  return (
    <TimeGridContext.Provider
      value={{
        columns,
        start,
        end,
        slot,
        hourHeight,
        rows,
        now,
        zone,
        locale,
        labels,
        names,
        times,
        formatTime,
        changes,
        businessHours,
        cellProps: grid.cellProps,
        canPick,
        mark:
          isMarking && range
            ? { columnId: columns[range.start.column]?.id ?? "", ...minutesIn(range) }
            : (selected ?? null),
        marked: isMarking && range && !isOneSlot(range) ? range : null,
        setHasAllDay,
        root,
      }}
    >
      <div
        ref={rootRef}
        data-slot="time-grid"
        data-dragging={isDragging ? "" : undefined}
        className={cn(
          "group/time-grid @container relative flex max-h-(--glowyx-time-grid-height,min(40rem,85dvh)) w-full flex-col overflow-hidden rounded-(--glowyx-time-grid-radius,--theme(--radius-lg)) border border-border bg-background text-foreground text-sm",
          className,
        )}
        style={
          {
            "--glowyx-time-grid-hour": rem(hourHeight),
            "--glowyx-time-grid-columns": count,
            ...style,
          } as CSSProperties
        }
        {...props}
      >
        <div
          ref={scroller}
          onScroll={onScroll}
          data-slot="time-grid-scroll"
          className={cn(
            "min-h-0 flex-1 snap-x snap-proximity overflow-auto overscroll-contain scroll-ps-[var(--glowyx-time-grid-gutter,3.5rem)]",
            "[--glowyx-time-grid-in-sight:1] @min-[25rem]:[--glowyx-time-grid-in-sight:min(3,var(--glowyx-time-grid-columns))] @min-[40rem]:[--glowyx-time-grid-in-sight:var(--glowyx-time-grid-columns)]",
          )}
          style={
            visibleColumns === undefined
              ? undefined
              : ({
                  "--glowyx-time-grid-in-sight": Math.max(1, Math.min(visibleColumns, count)),
                } as CSSProperties)
          }
        >
          <div
            {...grid.gridProps}
            role="grid"
            onMouseDown={onMouseDown}
            onClick={onClick}
            onKeyDownCapture={onKeyDownCapture}
            onKeyDown={onKeyDown}
            data-slot="time-grid-rows"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-colcount={columns.length}
            className={cn(
              tracks,
              "relative has-[[data-outside=after]]:[--glowyx-time-grid-late:1.625rem] has-[[data-outside=before]]:[--glowyx-time-grid-early:1.625rem]",
            )}
            style={{
              width: `max(${least}, calc(var(--glowyx-time-grid-gutter,3.5rem) + (100% - var(--glowyx-time-grid-gutter,3.5rem)) * ${count} / var(--glowyx-time-grid-in-sight)))`,
            }}
            suppressHydrationWarning
          >
            {children}
            <div
              aria-hidden="true"
              data-slot="time-grid-hours"
              className={cn("sticky start-0 z-20 col-start-1 row-start-2 bg-background", bands)}
            >
              {hours.map((minutes, i) => (
                <div
                  key={minutes}
                  data-slot="time-grid-hour"
                  className="overflow-hidden pe-2 pt-1 text-end text-muted-foreground text-xs tabular-nums leading-4"
                  style={{ height: heightOf((hours[i + 1] ?? end) - minutes) }}
                >
                  {renderHour ? (
                    renderHour(minutes)
                  ) : (
                    <bdi suppressHydrationWarning>{formatHour(minutes)}</bdi>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </TimeGridContext.Provider>
  );
});

/** Room above and below the hours for the strips of what lies outside them, once there is one. */
const bands = "pt-[var(--glowyx-time-grid-early,0px)] pb-[var(--glowyx-time-grid-late,0px)]";

const columnsIn = (element: HTMLElement | null) => [
  ...(element?.querySelectorAll<HTMLElement>("[data-slot=time-grid-column]") ?? []),
];

/** How far to scroll until a column is the first one. Below 0 where reading starts at the right. */
function leftOf(columns: readonly HTMLElement[], index: number): number {
  const [first, column] = [columns[0], columns[index]];
  return first && column ? column.offsetLeft - first.offsetLeft : 0;
}

export interface TimeGridHeaderOwnProps {
  /** Draws the head of a column. Default: its label, or the weekday over the day of the month. */
  renderColumn?: ((column: TimeGridColumnData) => ReactNode) | undefined;
  /** A short text above the hours, such as the zone. Screen readers don't get it. */
  corner?: ReactNode | undefined;
  /** What stays in sight below the heads: a TimeGridAllDay. */
  children?: ReactNode | undefined;
}

export type TimeGridHeaderProps = TimeGridHeaderOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof TimeGridHeaderOwnProps>;

/** The heads of the columns, which stay in sight while the hours scroll. */
export const TimeGridHeader = forwardRef<HTMLDivElement, TimeGridHeaderProps>(
  function TimeGridHeader({ renderColumn, corner, className, children, ...props }, ref) {
    const { columns, names, now, locale } = useGrid("TimeGridHeader");
    const row = useRef<HTMLDivElement>(null);
    useResizeObserver(row as RefObject<Element | null>, () => {
      const head = row.current?.parentElement;
      const box = head?.closest<HTMLElement>("[data-slot=time-grid-scroll]");
      // A slot that gets the focus isn't scrolled below the heads.
      if (head && box) box.style.scrollPaddingTop = `${head.offsetHeight}px`;
    });
    const hasSeveralDays = new Set(columns.map(({ date }) => date)).size > 1;
    return (
      <div
        ref={ref}
        role="rowgroup"
        data-slot="time-grid-header"
        className={cn(
          "sticky top-0 z-30 col-span-full row-start-1 border-border border-b bg-background",
          className,
        )}
        {...props}
      >
        <div ref={row} role="row" aria-rowindex={1} data-slot="time-grid-heads" className={tracks}>
          <div
            aria-hidden="true"
            data-slot="time-grid-corner"
            className="sticky start-0 z-10 col-start-1 flex items-end justify-end bg-background pe-2 pb-1.5 text-[0.6875rem] text-muted-foreground"
          >
            {corner}
          </div>
          {columns.map((column, index) => {
            const { id, date, label } = column;
            const isToday = date !== undefined && now?.startsWith(date);
            return (
              <div
                key={id}
                role="columnheader"
                aria-colindex={index + 1}
                aria-current={isToday ? "date" : undefined}
                data-slot="time-grid-head"
                data-today={isToday ? "" : undefined}
                className="relative flex min-w-0 flex-col items-center justify-end gap-0.5 px-1 py-2 text-center"
              >
                {renderColumn ? (
                  renderColumn(column)
                ) : (
                  <>
                    <Name>{names[index] ?? ""}</Name>
                    {label ? (
                      <span
                        aria-hidden="true"
                        data-slot="time-grid-label"
                        className="line-clamp-2 max-w-full wrap-anywhere font-medium"
                      >
                        {label}
                      </span>
                    ) : null}
                    {date && label && hasSeveralDays ? (
                      <span
                        aria-hidden="true"
                        data-slot="time-grid-date"
                        className={cn(
                          "text-muted-foreground text-xs",
                          isToday && "font-medium text-primary",
                        )}
                      >
                        {formatDate(date, { locale, parts: { weekday: "short", day: "numeric" } })}
                      </span>
                    ) : null}
                    {date && !label ? <Day date={date} isToday={isToday} locale={locale} /> : null}
                  </>
                )}
              </div>
            );
          })}
        </div>
        {children}
      </div>
    );
  },
);

function Day({
  date,
  isToday,
  locale,
}: {
  date: PlainDate;
  isToday: boolean | undefined;
  locale: Intl.LocalesArgument;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        data-slot="time-grid-weekday"
        className={cn(
          "max-w-full truncate text-muted-foreground text-xs",
          isToday && "font-medium text-primary",
        )}
        suppressHydrationWarning
      >
        {formatDate(date, { locale, parts: { weekday: "short" } })}
      </span>
      <span
        aria-hidden="true"
        data-slot="time-grid-day"
        className={cn(
          "grid h-8 min-w-8 place-items-center rounded-full px-1 font-medium text-lg tabular-nums leading-none",
          isToday &&
            "bg-(--glowyx-time-grid-today-fill,--theme(--color-primary)) text-primary-foreground forced-color-adjust-none forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
        )}
        suppressHydrationWarning
      >
        {formatDate(date, { locale, parts: { day: "numeric" } })}
      </span>
    </>
  );
}

const idOf = ({ id, event }: Pick<TimeGridItem, "id" | "event">, index: number) =>
  id ?? event?.id ?? index;

export interface TimeGridAllDayOwnProps<Bar extends TimeGridBar> {
  /** Rows of bars, as `layoutWeekEvents` gives them. */
  lanes?: readonly (readonly Bar[])[] | undefined;
  /** Draws a bar. It fills 24 px of height, and the width of its days. */
  children?: ((bar: Bar) => ReactNode) | undefined;
  /** Runs when the free part of a day in this row is pressed. */
  onDayPress?: ((columnId: string, details: TimeGridPickDetails) => void) | undefined;
}

export type TimeGridAllDayProps<Bar extends TimeGridBar = TimeGridBar> =
  TimeGridAllDayOwnProps<Bar> &
    Omit<HTMLAttributes<HTMLDivElement>, keyof TimeGridAllDayOwnProps<Bar>>;

/** The row for what takes whole days, inside TimeGridHeader. */
export const TimeGridAllDay = forwardRef(function TimeGridAllDay<Bar extends TimeGridBar>(
  { lanes = [], children, onDayPress, className, ...props }: TimeGridAllDayProps<Bar>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { columns, names, labels, cellProps, setHasAllDay } = useGrid("TimeGridAllDay");
  useIsomorphicLayoutEffect(() => {
    setHasAllDay(true);
    return () => setHasAllDay(false);
  }, [setHasAllDay]);
  const press = (event: Event, element: HTMLElement, columnId: string) => {
    if ((event.target as Element).closest("[data-slot=time-grid-bar]")) return false;
    onDayPress?.(columnId, { event, element });
    return onDayPress !== undefined;
  };
  return (
    <div
      ref={ref}
      role="row"
      aria-rowindex={2}
      data-slot="time-grid-all-day"
      className={cn(tracks, "border-border border-t", className)}
      {...props}
    >
      <div
        aria-hidden="true"
        data-slot="time-grid-all-day-label"
        className="sticky start-0 z-10 col-start-1 wrap-anywhere bg-background py-1.5 ps-1 pe-2 text-end text-muted-foreground text-xs leading-4"
      >
        {labels.allDay}
      </div>
      {columns.map(({ id }, index) => (
        <div
          key={id}
          role="gridcell"
          aria-colindex={index + 1}
          {...cellProps({ row: -1, column: index })}
          data-slot="time-grid-all-day-cell"
          className={cn("relative border-border border-s", slotFocus)}
          style={{ minHeight: `${Math.max(1, lanes.length) * 1.625 + 0.375}rem` }}
          onClick={(event) => press(event.nativeEvent, event.currentTarget, id)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== "Enter" && event.key !== " ") return;
            if (press(event.nativeEvent, event.currentTarget, id)) event.preventDefault();
          }}
        >
          <Name>{labels.slot(names[index] ?? "", labels.allDay)}</Name>
          {lanes.map((lane, row) =>
            lane.map((bar, at) =>
              bar.column === index ? (
                <div
                  key={idOf(bar, row * 1000 + at)}
                  data-slot="time-grid-bar"
                  className="absolute start-0.5 z-[1] grid h-6 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]"
                  style={{
                    top: `${row * 1.625 + 0.1875}rem`,
                    width: `calc(${bar.span * 100}% - 0.3125rem)`,
                  }}
                >
                  {children?.(bar)}
                </div>
              ) : null,
            ),
          )}
        </div>
      ))}
    </div>
  );
}) as (<Bar extends TimeGridBar>(
  props: TimeGridAllDayProps<Bar> & RefAttributes<HTMLDivElement>,
) => ReactElement) & { displayName?: string };

/** A part of a column's ground. What is outside the hours is cut off. */
function Stretch({
  span,
  from,
  name,
  className,
  children,
}: {
  span: MinuteSpan;
  from: number;
  name: string;
  className: string;
  children?: ReactNode | undefined;
}) {
  return (
    <div
      data-slot={`time-grid-${name}`}
      className={cn("absolute inset-x-0", className)}
      style={{ top: heightOf(span.start - from), height: heightOf(span.end - span.start) }}
    >
      {children}
    </div>
  );
}

const lines = {
  none: "border-transparent",
  hour: "border-border",
  part: "border-border/50",
};

type SlotProps = GridCellsCellProps & {
  rowIndex: number;
  columnIndex: number;
  /** In minutes. */
  height: number;
  line: keyof typeof lines;
  label: string;
  isMissing: boolean;
  canPick: boolean;
  children: ReactNode;
};

/** Names a slot with something in it: a label of its own would hide what that says. */
function Name({ children }: { children: string }) {
  return (
    <span data-slot="time-grid-name" className="sr-only" suppressHydrationWarning>
      {children}
    </span>
  );
}

/** Only a few of some hundred change when the focus moves: those with items, and two others. */
const Slot = memo(function Slot({
  rowIndex,
  columnIndex,
  height,
  line,
  label,
  isMissing,
  canPick,
  children,
  ...cell
}: SlotProps) {
  return (
    <div
      role="row"
      aria-rowindex={rowIndex}
      data-slot="time-grid-row"
      style={{ height: heightOf(height) }}
    >
      <div
        role="gridcell"
        aria-colindex={columnIndex}
        aria-label={children ? undefined : label}
        aria-disabled={isMissing || undefined}
        data-slot="time-grid-slot"
        className={cn(
          "relative h-full select-none border-t",
          lines[line],
          canPick && "hover:bg-accent/40 group-data-dragging/time-grid:hover:bg-transparent",
          slotFocus,
        )}
        suppressHydrationWarning
        {...cell}
      >
        {children ? <Name>{label}</Name> : null}
        {children}
      </div>
    </div>
  );
});

const slotFocus =
  "focus-visible:z-[2] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset";

export interface TimeGridColumnOwnProps<Item extends TimeGridItem> {
  /** The `id` of its column. */
  columnId: string;
  /** What is in it, in the order to read it. `layoutDayEvents` gives them so that none hides another. */
  items?: readonly Item[] | undefined;
  /** Draws an item. It fills the item's place. */
  children?: ((item: Item, place: TimeGridItemPlace) => ReactNode) | undefined;
}

export type TimeGridColumnProps<Item extends TimeGridItem = TimeGridItem> =
  TimeGridColumnOwnProps<Item> &
    Omit<HTMLAttributes<HTMLDivElement>, keyof TimeGridColumnOwnProps<Item>>;

/** The slots of one column with its items. Each item is in the slot it begins in. */
export const TimeGridColumn = forwardRef(function TimeGridColumn<Item extends TimeGridItem>(
  { columnId, items = [], children, className, style, ...props }: TimeGridColumnProps<Item>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const grid = useGrid("TimeGridColumn");
  const { columns, start, end, slot, rows, labels, locale, zone, mark } = grid;
  const index = columns.findIndex(({ id }) => id === columnId);
  const column = columns[index];
  // The columns may have changed a render earlier than what is drawn in them.
  if (!column) return null;

  const change = grid.changes[index];
  const hours = column.businessHours ?? grid.businessHours;
  const offsets = change &&
    zone &&
    change.kind === "repeated" && [
      timeZoneLabel(Date.parse(change.at) - 1, zone, locale),
      timeZoneLabel(change.at, zone, locale),
    ];

  const inside = items.map((item, i) => {
    const outside: TimeGridItemPlace["outside"] =
      item.top + item.height <= start && item.top < start
        ? "before"
        : item.top >= end
          ? "after"
          : undefined;
    const from = Math.min(Math.max(item.top, start), end - 1);
    return { item, id: idOf(item, i), outside, from, row: Math.floor((from - start) / slot) };
  });
  const strips = (side: "before" | "after") => inside.filter(({ outside }) => outside === side);

  const draw = ({ item, id, outside, from, row }: (typeof inside)[number]) => {
    const beside = outside ? strips(outside) : [];
    const { columns: places = 1, column: place = 0, span = 1 } = item;
    const [at, of, wide] = outside
      ? [beside.findIndex((strip) => strip.item === item), beside.length, 1]
      : [place, places, span];
    const until = Math.min(item.top + item.height, end);
    return (
      <div
        key={id}
        data-slot="time-grid-item"
        data-outside={outside}
        className={cn(
          "absolute z-[1] grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] p-px group-data-dragging/time-grid:pointer-events-none",
          outside && "h-[1.625rem]",
          outside === "before" && "bottom-full",
          outside === "after" && "top-full",
        )}
        style={{
          insetInlineStart: `calc((100% - ${FREE}) * ${at / of})`,
          width: `calc((100% - ${FREE}) * ${wide / of})`,
          ...(outside
            ? {}
            : {
                top: heightOf(from - (rows[row] ?? start)),
                height: heightOf(Math.max(until - from, 1)),
              }),
        }}
      >
        {children?.(item, { outside })}
      </div>
    );
  };

  const shown = mark?.columnId === columnId && {
    from: Math.max(mark.from, start),
    to: Math.min(mark.to, end),
  };

  return (
    <div
      ref={ref}
      role="rowgroup"
      aria-label={grid.names[index]}
      data-slot="time-grid-column"
      data-column-id={columnId}
      data-today={column.date !== undefined && grid.now?.startsWith(column.date) ? "" : undefined}
      className={cn(
        "relative isolate row-start-2 min-w-0 snap-start border-border border-s",
        bands,
        className,
      )}
      style={{ gridColumn: index + 2, ...style }}
      suppressHydrationWarning
      {...props}
    >
      <div data-slot="time-grid-slots" className="relative">
        <div
          aria-hidden="true"
          data-slot="time-grid-ground"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {hours
            ? closedSpans(column.date, hours, grid).map((span) => (
                <Stretch
                  key={span.start}
                  span={span}
                  from={start}
                  name="closed"
                  className="bg-muted/60"
                />
              ))
            : null}
          {change ? (
            <Stretch
              span={change}
              from={start}
              name={change.kind}
              className={
                change.kind === "missing"
                  ? "bg-[repeating-linear-gradient(135deg,var(--border)_0_1px,transparent_1px_7px)] bg-muted/60"
                  : "flex items-end justify-end border-warning border-s-2 bg-warning/10 px-1 text-[0.6875rem] text-muted-foreground leading-4"
              }
            >
              {offsets ? (
                <span data-slot="time-grid-offsets" className="truncate">
                  {offsets.join(", ")}
                </span>
              ) : null}
            </Stretch>
          ) : null}
        </div>
        {rows.map((minutes, row) => {
          const until = Math.min(end, minutes + slot);
          const isIn = change && minutes < change.end && until > change.start;
          const isMissing =
            change?.kind === "missing" && minutes >= change.start && until <= change.end;
          const name = labels.slot(grid.names[index] ?? "", grid.times[row] ?? "");
          const own = inside.filter((each) => each.row === row);
          const { marked } = grid;
          return (
            <Slot
              key={minutes}
              rowIndex={row + 3}
              columnIndex={index + 1}
              height={until - minutes}
              line={row === 0 ? "none" : minutes % 60 === 0 ? "hour" : "part"}
              label={
                isMissing
                  ? labels.missing(name)
                  : isIn && offsets
                    ? labels.repeated(name, offsets[0] ?? "", offsets[1] ?? "")
                    : name
              }
              isMissing={isMissing}
              canPick={grid.canPick && !isMissing}
              {...grid.cellProps({ row, column: index })}
              aria-selected={
                marked?.start.column === index && row >= marked.start.row && row <= marked.end.row
                  ? true
                  : undefined
              }
            >
              {own.length > 0 ? own.map(draw) : undefined}
            </Slot>
          );
        })}
        {mark && shown && shown.to > shown.from ? (
          <div
            aria-hidden="true"
            data-slot="time-grid-mark"
            className="pointer-events-none absolute start-0 end-2 z-[2] overflow-hidden rounded-md border border-primary bg-primary/15 px-1.5 text-xs tabular-nums leading-5 forced-colors:border-[Highlight] forced-colors:border-2"
            style={{
              top: heightOf(shown.from - start),
              height: heightOf(shown.to - shown.from),
            }}
          >
            {labels.range(grid.formatTime(mark.from), grid.formatTime(mark.to))}
          </div>
        ) : null}
      </div>
    </div>
  );
}) as (<Item extends TimeGridItem>(
  props: TimeGridColumnProps<Item> & RefAttributes<HTMLDivElement>,
) => ReactElement | null) & { displayName?: string };

export type TimeGridNowProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** The line of the present time, in today's column. It moves each minute. */
export const TimeGridNow = forwardRef<HTMLDivElement, TimeGridNowProps>(function TimeGridNow(
  { className, style, ...props },
  ref,
) {
  const { columns, now, start, end } = useGrid("TimeGridNow");
  if (now === null) return null;
  const minutes = timeToMinutes(now.slice(11));
  if (minutes < start || minutes >= end) return null;
  return columns.map(({ id, date }, index) =>
    date !== undefined && now.startsWith(date) ? (
      <div
        key={id}
        ref={ref}
        aria-hidden="true"
        data-slot="time-grid-now"
        className={cn("pointer-events-none relative z-10 row-start-2", bands, className)}
        style={{ gridColumn: index + 2, ...style }}
        {...props}
      >
        <div data-slot="time-grid-now-place" className="relative">
          <div
            data-slot="time-grid-now-line"
            className={cn(
              "absolute inset-x-0 h-0.5 -translate-y-1/2 bg-destructive forced-colors:bg-[Highlight]",
              "shadow-[0_0_0.625rem_color-mix(in_oklab,--theme(--color-destructive)_calc(var(--glow-dark,0)*80%),transparent)]",
              "before:-start-1 before:absolute before:top-1/2 before:size-2.5 before:-translate-y-1/2 before:rounded-full before:bg-inherit",
            )}
            style={{ top: heightOf(minutes - start) }}
          />
        </div>
      </div>
    ) : null,
  ) as unknown as ReactElement;
});
