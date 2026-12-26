"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import {
  type DateLabels,
  type DateSettings,
  DateSettingsProvider,
  type UseDateSettingsReturn,
  useDateSettings,
} from "../../hooks/use-date-settings.js";
import type { EventDragLabels, UseEventDragOptions } from "../../hooks/use-event-drag.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useToday } from "../../hooks/use-now.js";
import { formatDate, formatDateRange } from "../../lib/date-format.js";
import {
  addDays,
  addMonths,
  addYears,
  monthOf,
  monthRows,
  type PlainDate,
  startOfWeek,
  type Weekday,
} from "../../lib/date-utils.js";
import type { CalendarEvent } from "../../lib/event-layout.js";
import { eventStartText, eventTimeText } from "../../lib/event-time-text.js";
import { type Tone, toneRing, toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Label } from "./label.js";
import { Progress } from "./progress.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";

/** A meaning, or one of the chart colours for calendars of your own. */
export type EventCalendarTone = Tone | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

/** One of several calendars whose events are shown together. */
export interface EventCalendarSource {
  /** The `calendarId` of its events. */
  id: string;
  /** Its name, which is said behind the time of each of its events. */
  label: string;
  /** The colour of its events. One with a `tone` of its own keeps that. Default `"brand"`. */
  tone?: EventCalendarTone | undefined;
}

/** Which days a view shows, and how far the arrows go. */
export interface EventCalendarSpan {
  /** A month with the days around it that its weeks have, whole weeks, days from the present one, or a year. */
  unit: "day" | "week" | "month" | "year";
  /** How many days or weeks. Default `1`. */
  count?: number | undefined;
  /** The days, when the view shows others than these: a month of always six weeks. */
  range?: { start: PlainDate; end: PlainDate } | undefined;
}

export interface EventCalendarViewOption extends Partial<EventCalendarSpan> {
  /** `"month"`, `"week"`, `"day"`, `"agenda"`, `"resources"`, `"year"`, or a name of your own. */
  value: string;
  /** What people read. Default: the word for one of the six in `labels.views`. */
  label?: string | undefined;
  /** The letter that shows it. Default: the first of the six. One of your own has none. */
  shortcut?: string | undefined;
}

/** All words that the calendar writes, besides those of a DateSettingsProvider. */
export interface EventCalendarLabels extends DateLabels {
  /** The names of the views. English by default. */
  views: Partial<Record<string, string>>;
  /** Names the choice of a view. Default "View". */
  chooseView: string;
  /** Names the arrow back. Default "Previous week", "Previous 3 days". */
  previous: (unit: EventCalendarSpan["unit"], count: number) => string;
  /** Names the arrow on. Default "Next week". */
  next: (unit: EventCalendarSpan["unit"], count: number) => string;
  /** Default "all day". */
  allDay: string;
  /** Names an event. Default "Team lunch, Thursday 24 December, 12:00 to 13:00, Work". */
  event: (title: string, when: string, calendar: string | undefined) => string;
  /** Names the line that runs while events load. Default "Loading events". */
  loading: string;
  /** Names the legend. Default "Calendars". */
  calendars: string;
  /** What is said while an event is dragged: see useEventDrag. */
  drag: Partial<EventDragLabels>;
}

const english = {
  views: {
    month: "Month",
    week: "Week",
    day: "Day",
    agenda: "Agenda",
    resources: "Resources",
    year: "Year",
  },
  chooseView: "View",
  allDay: "all day",
  event: (title, when, calendar) => [title, when, calendar].filter(Boolean).join(", "),
  loading: "Loading events",
  calendars: "Calendars",
  drag: {},
} satisfies Partial<EventCalendarLabels>;

const steps = (word: string, unit: string, count: number) =>
  count === 1 ? `${word} ${unit}` : `${word} ${count} ${unit}s`;

const known: Record<string, EventCalendarSpan & { shortcut: string }> = {
  month: { unit: "month", shortcut: "m" },
  week: { unit: "week", shortcut: "w" },
  day: { unit: "day", shortcut: "d" },
  // From today on, and a month long: one that ends with the month would be empty on its last day.
  agenda: { unit: "day", count: 30, shortcut: "a" },
  resources: { unit: "day", shortcut: "r" },
  year: { unit: "year", shortcut: "y" },
};

const countOf = ({ count }: EventCalendarSpan) => Math.max(1, Math.trunc(count ?? 1) || 1);

/** The days a view is about, which its title names. */
function daysOf(span: EventCalendarSpan, date: PlainDate, weekStartsOn: Weekday) {
  const { unit } = span;
  if (unit === "year")
    return { start: `${date.slice(0, 4)}-01-01`, end: `${date.slice(0, 4)}-12-31` };
  if (unit === "month") {
    const rows = monthRows(monthOf(date), weekStartsOn);
    return { start: rows[0]?.[0] ?? date, end: rows.at(-1)?.at(-1) ?? date };
  }
  const start = unit === "week" ? startOfWeek(date, weekStartsOn) : date;
  return { start, end: addDays(start, countOf(span) * (unit === "week" ? 7 : 1) - 1) };
}

function dateAfter(span: EventCalendarSpan, date: PlainDate, by: 1 | -1): PlainDate {
  const count = countOf(span) * by;
  if (span.unit === "year") return addYears(date, count);
  if (span.unit === "month") return addMonths(date, count);
  return addDays(date, span.unit === "week" ? count * 7 : count);
}

const spanKey = ({ unit, count, range }: EventCalendarSpan) =>
  [unit, count ?? 1, range?.start, range?.end].join(" ");

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();
function warnOfTwins(events: readonly CalendarEvent[]): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  const seen = new Set<string>();
  for (const { id } of events) {
    if (seen.has(id) && !warned.has(id)) {
      warned.add(id);
      console.warn(
        `Glowyx UI: two events of an EventCalendar have the id ${JSON.stringify(id)}. Give each date of an event that repeats one of its own, such as "${id}/2026-12-24".`,
      );
    }
    seen.add(id);
  }
}

/** What an event looks like when the app draws it, and where. */
export interface EventCalendarRenderDetails {
  view: string;
  /** There is one line only. */
  compact: boolean;
  /** When it begins: "12:00", or an empty text when it is all day. */
  time: string;
}

/** The rows of a view that has some, such as people, rooms or cars. */
export interface EventCalendarResources {
  /** What the field is called that asks for one: "Van". */
  label: string;
  /** From top to bottom. An `id` is the `resourceId` of its events. */
  list: readonly { id: string; label: string; group?: string | undefined }[];
}

type DragOptions<Data> = UseEventDragOptions<Data>;

interface EventCalendarSharedProps<Data> {
  /** Yours to keep: the calendar changes none of them. */
  events: readonly CalendarEvent<Data>[];
  /** Asked with the event as it would be. `false`, or the reason in words, refuses the place. */
  canDrop?: DragOptions<Data>["canDrop"] | undefined;
  /**
   * An event was moved or stretched: change your data here. A promise that fails puts it back. Without
   * this the calendar is only to read.
   */
  onEventChange?: DragOptions<Data>["onCommit"] | undefined;
  /** Somebody drew a new event in an empty place. */
  onEventCreate?: DragOptions<Data>["onCreate"] | undefined;
  /** Something without a time was put into the calendar. */
  onEventPlace?: DragOptions<Data>["onPlace"] | undefined;
  /** The calendars that events come from, by their `calendarId`. */
  calendars?: readonly EventCalendarSource[] | undefined;
  /** Draws the inside of an event in every view. */
  renderEvent?:
    | ((event: CalendarEvent<Data>, details: EventCalendarRenderDetails) => ReactNode)
    | undefined;
  /** Runs when an event is pressed, with its element, to open a popover beside it. */
  onEventPress?:
    | ((
        event: CalendarEvent<Data>,
        details: { element: HTMLElement; event: Event; view: string },
      ) => void)
    | undefined;
  /** How the events are filled. Default `"soft"`. */
  eventVariant?: "soft" | "solid" | "outline" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Events are on their way. Those of before stay to be read. Default `false`. */
  loading?: boolean | undefined;
}

export interface EventCalendarOwnProps<Data = unknown>
  extends EventCalendarSharedProps<Data>,
    Omit<DateSettings, "labels" | "system"> {
  /** The day the views are about, such as "2026-12-24". */
  date?: PlainDate | undefined;
  /** The day at the start. Default: today, also when midnight comes, until somebody goes elsewhere. */
  defaultDate?: PlainDate | undefined;
  onDateChange?: ((date: PlainDate) => void) | undefined;
  /** The view that is shown. */
  view?: string | undefined;
  /** The view at the start. Default: the first of `views`. */
  defaultView?: string | undefined;
  onViewChange?: ((view: string) => void) | undefined;
  /** The views that stand inside, in the order in which they are offered. Default `["month"]`. */
  views?: readonly (string | EventCalendarViewOption)[] | undefined;
  /** Says which days can be seen, once when the calendar appears and then after each change. Load their events here. */
  onRangeChange?:
    | ((range: { start: PlainDate; end: PlainDate }, details: { view: string }) => void)
    | undefined;
  /** The ids of the calendars that are switched off. */
  hiddenCalendars?: readonly string[] | undefined;
  defaultHiddenCalendars?: readonly string[] | undefined;
  onHiddenCalendarsChange?: ((hidden: readonly string[]) => void) | undefined;
  /** `false` lets nobody move, draw or place anything. Default `true`. */
  editable?: boolean | undefined;
  /** Which events can be moved and stretched. One that is `readOnly` never can. Default: all others. */
  canEdit?: ((event: CalendarEvent<Data>) => boolean) | undefined;
  /** The letters T, M, W, D and A go to today and to a view while the focus is inside. Default `true`. */
  shortcuts?: boolean | undefined;
  /** The title's level among the headings of the page. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** Your own words. Those you leave out are English, or a DateSettingsProvider's. */
  labels?:
    | { [Name in keyof EventCalendarLabels]?: EventCalendarLabels[Name] | undefined }
    | undefined;
}

export type EventCalendarProps<Data = unknown> = EventCalendarOwnProps<Data> &
  Omit<HTMLAttributes<HTMLElement>, keyof EventCalendarOwnProps>;

export interface UseEventCalendarReturn<Data = unknown>
  extends Pick<EventCalendarSharedProps<Data>, "onEventPress" | "renderEvent"> {
  /** The events to draw: without those of a calendar that is off, and with a guest. */
  events: readonly CalendarEvent<Data>[];
  /** The day the views are about. `null` on a server that isn't told the day. */
  date: PlainDate | null;
  setDate: (date: PlainDate) => void;
  /** `null` until the browser knows it. */
  today: PlainDate | null;
  view: string;
  setView: (view: string) => void;
  /** The views that stand inside, with their names. */
  views: readonly { value: string; label: string; shortcut: string | undefined }[];
  /** The first and the last day that can be seen. */
  range: { start: PlainDate; end: PlainDate } | null;
  /** "December 2026", "21–27 December 2026". */
  title: string;
  /** The two arrows. */
  previous: { label: string; go: () => void };
  next: { label: string; go: () => void };
  goToToday: () => void;
  /** Shows one day, in the day view when there is one. For the press on a day's number. */
  openDay: (date: PlainDate) => void;
  calendars: readonly EventCalendarSource[];
  /** The ids of those that are off. */
  hiddenCalendars: readonly string[];
  setHiddenCalendars: (hidden: readonly string[]) => void;
  /** Whether an event can be moved. */
  canEdit: (event: CalendarEvent<Data>) => boolean;
  toneOf: (event: CalendarEvent<Data>) => EventCalendarTone;
  /** The whole name of an event: its title, when it is, and its calendar. */
  nameOf: (event: CalendarEvent<Data>) => string;
  eventVariant: "soft" | "solid" | "outline";
  size: "sm" | "md";
  loading: boolean;
  headingLevel: 1 | 2 | 3 | 4 | 5 | 6;
  /** The language, the time zone, the first day of the week and the like. */
  settings: UseDateSettingsReturn;
  labels: EventCalendarLabels;
  /** Hand it to useEventDrag in a view of your own: `useEventDrag(calendar.dragOptions)`. */
  dragOptions: DragOptions<Data>;
  /** The element around the view. */
  contentRef: RefObject<HTMLDivElement | null>;
  /** Shows an event that is only on its way into the calendar, from a list beside it, or none. */
  setGuest: (event: CalendarEvent<Data> | null) => void;
  /** The rows of the view that is shown, or `null` when it has none. */
  resources: EventCalendarResources | null;
  /** For a view with rows: a list beside it then asks for one, and each is said by its name. */
  setResources: (resources: EventCalendarResources | null) => void;
}

interface Inside extends UseEventCalendarReturn {
  titleId: string;
  /** The view says which days it shows. */
  tell: (view: string, span: EventCalendarSpan) => void;
}

const EventCalendarContext = createContext<Inside | null>(null);

function useInside(): Inside {
  const context = useContext(EventCalendarContext);
  if (!context) throw new Error("Glowyx UI: this part has to stand inside an EventCalendar.");
  return context;
}

/**
 * What a view needs to know: the events, the days and the words of the EventCalendar around it. A view
 * that shows other days than its name says, three instead of a week, gives them as `span`.
 */
export function useEventCalendar<Data = unknown>(
  span?: EventCalendarSpan,
): UseEventCalendarReturn<Data> {
  const calendar = useInside();
  const { tell, view } = calendar;
  const key = span && spanKey(span);
  // The key says all that is in the span, which is written anew in each render.
  useIsomorphicLayoutEffect(() => {
    if (span) tell(view, span);
  }, [tell, view, key]);
  return calendar as unknown as UseEventCalendarReturn<Data>;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

/** Letters typed here are meant for it. */
const TYPED =
  "input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=combobox],[role=listbox]";

const Frame = forwardRef<HTMLElement, EventCalendarProps>(function EventCalendar(
  {
    events: given,
    calendars = [],
    date: ownDate,
    defaultDate,
    onDateChange,
    view: ownView,
    defaultView,
    onViewChange,
    views: offered = ["month"],
    onRangeChange,
    hiddenCalendars: ownHidden,
    defaultHiddenCalendars = [],
    onHiddenCalendarsChange,
    onEventChange,
    onEventCreate,
    onEventPlace,
    onEventPress,
    renderEvent,
    canDrop,
    canEdit: mayEdit,
    editable = true,
    eventVariant = "soft",
    size = "md",
    loading = false,
    shortcuts = true,
    headingLevel = 2,
    locale,
    timeZone,
    weekStartsOn,
    weekend,
    hourCycle,
    now,
    labels,
    onKeyDown,
    className,
    children,
    ...props
  },
  ref,
) {
  const dates = { locale, timeZone, weekStartsOn, weekend, hourCycle, now, labels };
  const settings = useDateSettings(dates);
  const said = settings.labels as DateLabels & Partial<EventCalendarLabels>;
  const words: EventCalendarLabels = {
    // One month and one year have their words in every date piece already.
    previous: (unit, count) =>
      count === 1 && unit === "month"
        ? said.previousMonth
        : count === 1 && unit === "year"
          ? said.previousYear
          : steps("Previous", unit, count),
    next: (unit, count) =>
      count === 1 && unit === "month"
        ? said.nextMonth
        : count === 1 && unit === "year"
          ? said.nextYear
          : steps("Next", unit, count),
    ...english,
    ...said,
    views: { ...english.views, ...said.views },
  };

  const options = offered.map((entry): EventCalendarViewOption & EventCalendarSpan => {
    const option = typeof entry === "string" ? { value: entry } : entry;
    const usual: Partial<EventCalendarSpan> | undefined = known[option.value];
    return { ...usual, ...option, unit: option.unit ?? usual?.unit ?? "month" };
  });
  const views = options.map(({ value, label, shortcut }) => ({
    value,
    label: label ?? words.views[value] ?? value,
    shortcut,
  }));
  const [view, setView] = useControllableState({
    value: ownView,
    defaultValue: defaultView ?? views[0]?.value ?? "month",
    onValueChange: onViewChange,
    name: "view",
  });

  const today = useToday({ timeZone: settings.timeZone, now: settings.now });
  // `null` follows today, over midnight too, until somebody goes to another day.
  const [chosen, choose] = useControllableState<PlainDate | null>({
    value: ownDate,
    defaultValue: defaultDate ?? null,
    onValueChange: onDateChange as ((date: PlainDate | null) => void) | undefined,
    name: "date",
  });
  const date = chosen ?? today;

  const [hidden, setHidden] = useControllableState<readonly string[]>({
    value: ownHidden,
    defaultValue: defaultHiddenCalendars,
    onValueChange: onHiddenCalendarsChange,
    name: "hiddenCalendars",
  });

  const [told, setTold] = useState<{ view: string; span: EventCalendarSpan } | null>(null);
  /** What the view says now, before this has been drawn again with it. */
  const heard = useRef(told);
  const [tell] = useState(() => (view: string, span: EventCalendarSpan) => {
    heard.current = { view, span };
    setTold(heard.current);
  });
  const option = options.find(({ value }) => value === view);
  const span: EventCalendarSpan =
    told?.view === view ? told.span : (option ?? known[view] ?? { unit: "month" });
  const count = countOf(span);
  const about = date ? daysOf(span, date, settings.weekStartsOn) : null;
  const range = span.range ?? about;

  const { locale: language } = settings;
  let title = "";
  if (date && about) {
    if (span.unit === "year") {
      title = formatDate(date, { locale: language, parts: { year: "numeric" } });
    } else if (span.unit === "month") {
      title = formatDate(monthOf(date), { locale: language, dateStyle: "long" });
    } else if (about.start === about.end) {
      title = formatDate(date, {
        locale: language,
        parts: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
      });
    } else title = formatDateRange(about, { locale: language, dateStyle: "long" });
  }

  const { announce, region } = useAnnounce();
  const lastTitle = useRef("");
  useEffect(() => {
    // Not when the page opens: it is a heading, and read as one.
    if (lastTitle.current && title && lastTitle.current !== title) announce(title);
    lastTitle.current = title;
  }, [title, announce]);

  const lastRange = useRef("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: asked for other days, and not by another function
  useEffect(() => {
    // The view has just said that it shows other days. They come with the next drawing.
    const next = heard.current;
    if (next?.view === view && spanKey(next.span) !== spanKey(span)) return;
    const key = `${range?.start} ${range?.end}`;
    if (!range || lastRange.current === key) return;
    lastRange.current = key;
    onRangeChange?.({ start: range.start, end: range.end }, { view });
    // eslint-disable-next-line -- asked for other days, and not by another function
  }, [range?.start, range?.end, view, spanKey(span)]);

  useEffect(() => warnOfTwins(given), [given]);

  const [guest, setGuest] = useState<CalendarEvent | null>(null);
  const events = useMemo(() => {
    const shown = given.filter(({ calendarId }) => !calendarId || !hidden.includes(calendarId));
    return guest && !shown.some(({ id }) => id === guest.id) ? [...shown, guest] : shown;
  }, [given, hidden, guest]);

  const [resources, setRows] = useState<EventCalendarResources | null>(null);
  // A view may write its rows anew in each render, and hears of each change here.
  const [setResources] = useState(
    () => (next: EventCalendarResources | null) =>
      setRows((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next)),
  );

  const contentRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const goBy = (by: 1 | -1) => date && choose(dateAfter(span, date, by));
  const goToToday = () => today && choose(today);
  const sourceOf = (event: CalendarEvent) => calendars.find(({ id }) => id === event.calendarId);
  const canEdit = (event: CalendarEvent) =>
    editable && onEventChange !== undefined && !event.readOnly && (mayEdit?.(event) ?? true);
  const zone = settings.timeZone;

  /** Those that are being saved, as they will be if that works. */
  const [saving] = useState(() => new Set<CalendarEvent>());
  /** Hands one to the app. Whichever way it came, its new place is held until the app has answered. */
  const save = <Details extends { revert: () => void }>(
    event: CalendarEvent,
    details: Details,
    tell: (details: Details) => unknown,
  ): unknown => {
    const free = () => void saving.delete(event);
    const revert = () => {
      free();
      details.revert();
    };
    saving.add(event);
    let answer: unknown;
    try {
      answer = tell({ ...details, revert });
      return answer;
    } finally {
      if (isPromise(answer)) answer.then(free, free);
      else free();
    }
  };

  const calendar: Inside = {
    events,
    calendars,
    date,
    setDate: choose,
    today,
    view,
    setView,
    views,
    range,
    title,
    previous: { label: words.previous(span.unit, count), go: () => goBy(-1) },
    next: { label: words.next(span.unit, count), go: () => goBy(1) },
    goToToday,
    openDay: (day) => {
      choose(day);
      if (views.some(({ value }) => value === "day")) setView("day");
    },
    hiddenCalendars: hidden,
    setHiddenCalendars: setHidden,
    canEdit,
    toneOf: (event) => event.tone ?? sourceOf(event)?.tone ?? "brand",
    nameOf: (event) => {
      const { allDay, range } = words;
      const { hourCycle } = settings;
      const when = eventTimeText(event, {
        ...{ timeZone: zone, locale: language, hourCycle, allDay, range },
      });
      return words.event(event.title, when, sourceOf(event)?.label);
    },
    onEventPress,
    renderEvent,
    eventVariant,
    size,
    loading,
    headingLevel,
    settings,
    labels: words,
    dragOptions: {
      ...{ events, gridRef: contentRef, timeZone: zone, canMove: canEdit },
      // With those of a calendar that is off: nobody sees them, and they have their time all the same.
      canDrop:
        canDrop &&
        ((event, details) => canDrop(event, { ...details, events: [...given, ...saving] })),
      ...(editable && {
        onCommit:
          onEventChange &&
          ((event, change, details) =>
            save({ ...event, ...change }, details, (more) => onEventChange(event, change, more))),
        onCreate:
          onEventCreate &&
          ((change, details) =>
            save({ id: `new/${saving.size}`, title: "", ...change }, details, (more) =>
              onEventCreate(change, more),
            )),
        onPlace:
          onEventPlace &&
          ((item, change, details) =>
            save({ id: item.id, title: item.title, data: item.data, ...change }, details, (more) =>
              onEventPlace(item, change, more),
            )),
      }),
      resourceLabel: (id) => resources?.list.find((row) => row.id === id)?.label,
      labels: { allDay: words.allDay, ...words.drag },
    },
    contentRef,
    setGuest,
    resources,
    setResources,
    titleId,
    tell,
  };

  const onLetter = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const target = event.target as Element;
    if (
      !shortcuts ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      // A popover belongs to it in React and stands elsewhere on the page.
      !event.currentTarget.contains(target) ||
      target.closest(TYPED)
    ) {
      return;
    }
    const letter = event.key.toLowerCase();
    const wanted = views.find(({ shortcut }) => shortcut?.toLowerCase() === letter);
    if (letter === "t") goToToday();
    else if (wanted) setView(wanted.value);
    else return;
    event.preventDefault();
  };

  return (
    <DateSettingsProvider {...dates}>
      <EventCalendarContext.Provider value={calendar}>
        <section
          ref={ref}
          data-slot="event-calendar"
          data-size={size}
          aria-labelledby={props["aria-label"] ? undefined : titleId}
          className={cn(
            // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
            "[contain-intrinsic-inline-size:min(20rem,75vw)]",
            "@container/event-calendar relative flex min-w-0 flex-col rounded-(--glowyx-event-calendar-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
            size === "sm" ? "text-xs" : "text-sm",
            className,
          )}
          onKeyDown={onLetter}
          {...props}
        >
          {children}
          {region}
        </section>
      </EventCalendarContext.Provider>
    </DateSettingsProvider>
  );
});

/**
 * The frame of a calendar. It knows the events, the day and the view, and its parts and views read them
 * from it. Every other prop goes to the section around all of it.
 */
// forwardRef loses the type of the events' data, which the functions are given.
export const EventCalendar = Frame as unknown as <Data = unknown>(
  props: EventCalendarProps<Data> & RefAttributes<HTMLElement>,
) => ReactElement;

export type EventCalendarHeaderProps = HTMLAttributes<HTMLDivElement>;

/** The row above the view, for the title, the arrows and the choice of a view. It wraps. */
export const EventCalendarHeader = forwardRef<HTMLDivElement, EventCalendarHeaderProps>(
  function EventCalendarHeader({ className, ...props }, ref) {
    const { size } = useInside();
    return (
      <div
        ref={ref}
        data-slot="event-calendar-header"
        className={cn(
          "flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2",
          size === "sm" ? "px-3 py-2" : "px-4 py-3",
          className,
        )}
        {...props}
      />
    );
  },
);

export type EventCalendarTitleProps = HTMLAttributes<HTMLHeadingElement>;

/** The days that are shown, in words: "December 2026". It names the calendar. */
export const EventCalendarTitle = forwardRef<HTMLHeadingElement, EventCalendarTitleProps>(
  function EventCalendarTitle({ className, children, ...props }, ref) {
    const { size, title, titleId, headingLevel } = useInside();
    const Heading = `h${headingLevel}` as "h2";
    return (
      <Heading
        ref={ref}
        id={titleId}
        data-slot="event-calendar-title"
        className={cn(
          "me-auto min-w-0 wrap-anywhere text-balance font-medium",
          size === "sm" ? "text-base leading-snug" : "text-xl leading-snug",
          className,
        )}
        suppressHydrationWarning
        {...props}
      >
        {/* The room of a line while the day isn't known. */}
        {children ?? (title || " ")}
      </Heading>
    );
  },
);

export type EventCalendarNavProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** Back, today, and on. */
export const EventCalendarNav = forwardRef<HTMLDivElement, EventCalendarNavProps>(
  function EventCalendarNav({ className, ...props }, ref) {
    const { size, previous, next, goToToday, labels } = useInside();
    const icon = size === "sm" ? "icon-sm" : "icon";
    // On a phone with large text the three would be wider than the page.
    const slim = "@max-[14rem]/event-calendar:w-6";
    const arrow = { variant: "ghost", size: icon, className: slim } as const;
    return (
      <div
        ref={ref}
        data-slot="event-calendar-nav"
        className={cn(
          "flex max-w-full shrink-0 flex-wrap items-center gap-1 @max-[14rem]/event-calendar:gap-0 print:hidden",
          className,
        )}
        {...props}
      >
        <Button {...arrow} aria-label={previous.label} onClick={previous.go}>
          <ChevronLeftIcon
            aria-hidden="true"
            data-slot="event-calendar-arrow"
            className="rtl:rotate-180"
          />
        </Button>
        <Button
          variant="outline"
          size={size}
          className="@max-[14rem]/event-calendar:px-2"
          onClick={goToToday}
        >
          {labels.today}
        </Button>
        <Button {...arrow} aria-label={next.label} onClick={next.go}>
          <ChevronRightIcon
            aria-hidden="true"
            data-slot="event-calendar-arrow"
            className="rtl:rotate-180"
          />
        </Button>
      </div>
    );
  },
);

export type EventCalendarViewsProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

/** The choice of a view: buttons, or a list where the calendar is narrow. Nothing with one view. */
export const EventCalendarViews = forwardRef<HTMLDivElement, EventCalendarViewsProps>(
  function EventCalendarViews({ className, ...props }, ref) {
    const { size, view, views, setView, labels } = useInside();
    if (views.length < 2) return null;
    return (
      <div
        ref={ref}
        data-slot="event-calendar-views"
        className={cn("min-w-0 print:hidden", className)}
        {...props}
      >
        <ToggleGroup
          aria-label={labels.chooseView}
          size={size}
          value={[view]}
          // A press on the one that is shown would leave none.
          onValueChange={([next]) => next && setView(next)}
          className="@max-2xl/event-calendar:hidden gap-0.5"
        >
          {views.map(({ value, label }) => (
            <Toggle key={value} value={value}>
              {label}
            </Toggle>
          ))}
        </ToggleGroup>
        <Select items={views} value={view} onValueChange={(next) => next && setView(next)}>
          <SelectTrigger
            size={size}
            aria-label={labels.chooseView}
            className="@2xl/event-calendar:hidden w-auto"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {views.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  },
);

export interface EventCalendarContentOwnProps {
  /** Shows what is inside only while this view is chosen. Default: always. */
  view?: string | undefined;
}

export type EventCalendarContentProps = EventCalendarContentOwnProps &
  HTMLAttributes<HTMLDivElement>;

/** The place of the views. While events load, a line runs along its top. */
export const EventCalendarContent = forwardRef<HTMLDivElement, EventCalendarContentProps>(
  function EventCalendarContent({ view, className, children, ...props }, forwardedRef) {
    const calendar = useInside();
    const ref = useMergedRefs(calendar.contentRef, forwardedRef);
    if (view !== undefined && view !== calendar.view) return null;
    return (
      <div
        ref={ref}
        data-slot="event-calendar-content"
        data-view={calendar.view}
        aria-busy={calendar.loading || undefined}
        className={cn("relative min-w-0 border-border border-t", className)}
        {...props}
      >
        {calendar.loading && (
          <Progress
            value={null}
            aria-label={calendar.labels.loading}
            className="absolute inset-x-0 -top-px z-10 [&>[data-slot=progress-track]]:h-0.5 [&>[data-slot=progress-track]]:rounded-none"
          />
        )}
        {children}
      </div>
    );
  },
);

const tones: Record<EventCalendarTone, string> = {
  ...toneRing,
  "chart-1": "[--glowyx-tone:--theme(--color-chart-1)]",
  "chart-2": "[--glowyx-tone:--theme(--color-chart-2)]",
  "chart-3": "[--glowyx-tone:--theme(--color-chart-3)]",
  "chart-4": "[--glowyx-tone:--theme(--color-chart-4)]",
  "chart-5": "[--glowyx-tone:--theme(--color-chart-5)]",
};
const solidChart = "border border-transparent [print-color-adjust:exact]";
const solids: Record<EventCalendarTone, string> = {
  ...toneSurfaces.solid,
  "chart-1": cn(solidChart, "bg-chart-1 text-chart-on-1"),
  "chart-2": cn(solidChart, "bg-chart-2 text-chart-on-2"),
  "chart-3": cn(solidChart, "bg-chart-3 text-chart-on-3"),
  "chart-4": cn(solidChart, "bg-chart-4 text-chart-on-4"),
  "chart-5": cn(solidChart, "bg-chart-5 text-chart-on-5"),
};

const looks = {
  // Opaque, for an event that lies over another.
  soft: [
    "bg-[color-mix(in_oklab,var(--glowyx-tone)_calc(15%_+_10%_*_var(--glow-dark,0)),--theme(--color-card))] [print-color-adjust:exact]",
    "forced-colors:border",
  ].join(" "),
  outline: "border border-(--glowyx-tone) bg-card",
};
const bar =
  "before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-(--glowyx-tone) forced-colors:before:bg-[CanvasText]";

export interface EventCalendarEventOwnProps {
  event: CalendarEvent;
  /**
   * `"block"` for a box among the hours, with the time below the title. `"line"` for a bar in a month.
   * `"dot"` has no fill, for an event of some hours in a full month. Default `"block"`.
   */
  layout?: "block" | "line" | "dot" | undefined;
  /** It began before what is shown, so it has no corners and no bar there. Default `false`. */
  startsBefore?: boolean | undefined;
  /** It goes on after what is shown. Default `false`. */
  endsAfter?: boolean | undefined;
  /** Writes when it begins. An all-day event has no time. Default `true`. */
  showTime?: boolean | undefined;
}

export type EventCalendarEventProps = EventCalendarEventOwnProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof EventCalendarEventOwnProps | "type">;

/**
 * An event as every view draws it: a button when it can be pressed or moved, else a text. Spread
 * `getEventProps` of useEventDrag on it, and put its handles inside.
 */
export const EventCalendarEvent = forwardRef<HTMLButtonElement, EventCalendarEventProps>(
  function EventCalendarEvent(
    {
      event,
      layout = "block",
      startsBefore = false,
      endsAfter = false,
      showTime = true,
      onClick,
      "aria-label": label,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const calendar = useInside();
    const { eventVariant, size, view, onEventPress, renderEvent, settings } = calendar;
    const { timeZone, locale, hourCycle } = settings;
    const tone = calendar.toneOf(event);
    const isPressed = Boolean(onEventPress ?? onClick);
    const compact = layout !== "block";
    const time = eventStartText(event, { timeZone, locale, hourCycle });
    const look = layout === "dot" ? "plain" : eventVariant;

    const inside = renderEvent?.(event, { view, compact, time }) ?? (
      <>
        {layout === "dot" && (
          <span
            data-slot="event-calendar-event-dot"
            className="size-2 shrink-0 rounded-full bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
          />
        )}
        {compact && showTime && time && (
          <bdi
            data-slot="event-calendar-event-time"
            className="shrink-0 tabular-nums"
            suppressHydrationWarning
          >
            {time}
          </bdi>
        )}
        <span
          data-slot="event-calendar-event-title"
          className={cn("min-w-0 font-medium", compact ? "truncate" : "wrap-anywhere")}
        >
          {event.title}
        </span>
        {!compact && showTime && time && (
          <bdi
            data-slot="event-calendar-event-time"
            className="tabular-nums"
            suppressHydrationWarning
          >
            {time}
          </bdi>
        )}
      </>
    );
    const shared = {
      "data-slot": "event-calendar-event",
      "data-tone": tone,
      "data-variant": look,
      "data-layout": layout,
      className: cn(
        "relative flex min-h-6 w-full min-w-0 select-none overflow-hidden rounded-(--glowyx-event-calendar-event-radius,--theme(--radius-md)) text-start text-foreground",
        tones[tone],
        size === "sm" ? "text-[0.6875rem] leading-4" : "text-xs leading-4",
        compact ? "items-center gap-1.5 px-2 py-1" : "flex-col items-start gap-x-1.5 px-2 py-1",
        look === "plain" && "hover:bg-muted",
        look === "solid" && solids[tone],
        (look === "soft" || look === "outline") && looks[look],
        look === "soft" && !startsBefore && bar,
        look === "soft" && "ps-2.5",
        startsBefore && "rounded-s-none",
        endsAfter && "rounded-e-none",
        isPressed
          ? "cursor-(--glowyx-cursor-action,pointer)"
          : calendar.canEdit(event) && "cursor-grab",
        "focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "data-dragging:z-20 data-dragging:cursor-grabbing data-dragging:shadow-lg data-pending:opacity-70",
        // Hatched, and dashed for eyes and modes that don't see the hatching.
        "data-refused:bg-[image:repeating-linear-gradient(-45deg,transparent_0_6px,--theme(--color-destructive/30%)_6px_8px)] data-refused:outline-2 data-refused:outline-destructive data-refused:outline-dashed data-refused:-outline-offset-2",
        className,
      ),
    };

    // The name is a text and not an aria-label: it begins with the title, for those who speak to the
    // page, and has more in it than one can see.
    const content = (
      <>
        <span data-slot="event-calendar-event-name" className="sr-only" suppressHydrationWarning>
          {label ?? calendar.nameOf(event)}
        </span>
        <span aria-hidden="true" data-slot="event-calendar-event-look" className="contents">
          {inside}
        </span>
      </>
    );
    if (!isPressed && !calendar.canEdit(event)) {
      return (
        <div
          ref={ref as Ref<HTMLElement> as Ref<HTMLDivElement>}
          {...shared}
          {...(props as HTMLAttributes<HTMLElement>)}
        >
          {content}
        </div>
      );
    }
    return (
      <button
        ref={ref}
        type="button"
        {...shared}
        {...props}
        onClick={(press) => {
          onClick?.(press);
          if (press.defaultPrevented) return;
          onEventPress?.(event, { element: press.currentTarget, event: press.nativeEvent, view });
        }}
      >
        {content}
        {children}
      </button>
    );
  },
);

export type EventCalendarLegendProps = Omit<HTMLAttributes<HTMLUListElement>, "children">;

/** The calendars with their colours, each with a box that shows or hides its events. */
export const EventCalendarLegend = forwardRef<HTMLUListElement, EventCalendarLegendProps>(
  function EventCalendarLegend({ className, ...props }, ref) {
    const { calendars, hiddenCalendars, setHiddenCalendars, labels } = useInside();
    return (
      <ul
        ref={ref}
        data-slot="event-calendar-legend"
        aria-label={labels.calendars}
        className={cn("m-0 flex min-w-0 list-none flex-wrap gap-x-4 gap-y-1 p-0", className)}
        {...props}
      >
        {calendars.map(({ id, label, tone = "brand" }) => (
          <li key={id} data-slot="event-calendar-legend-item" className="min-w-0">
            <Label className="min-h-6 items-center gap-2 font-normal text-sm">
              <Checkbox
                checked={!hiddenCalendars.includes(id)}
                onCheckedChange={(on) =>
                  setHiddenCalendars(
                    on ? hiddenCalendars.filter((other) => other !== id) : [...hiddenCalendars, id],
                  )
                }
              />
              <span
                aria-hidden="true"
                data-slot="event-calendar-legend-tone"
                className={cn(
                  "size-2.5 shrink-0 rounded-[3px] bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:forced-color-adjust-none",
                  tones[tone],
                )}
              />
              <span data-slot="event-calendar-legend-label" className="min-w-0 wrap-anywhere">
                {label}
              </span>
            </Label>
          </li>
        ))}
      </ul>
    );
  },
);
