"use client";

import { cn } from "cn";
import { CalendarClockIcon, ChevronDownIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { asGuest, guestOf, useEventCalendarOutlet } from "../../hooks/use-event-calendar-outlet.js";
import { type UseEventDragReturn, useEventDrag } from "../../hooks/use-event-drag.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type DateTimeRules, valueAt, wallOf } from "../../lib/date-time-picker-value.js";
import type { PlainDate, PlainTime } from "../../lib/date-utils.js";
import { formatDuration } from "../../lib/duration-format.js";
import type { EventChange, EventDragItem } from "../../lib/event-drag-math.js";
import { type CalendarEvent, eventSpan } from "../../lib/event-layout.js";
import { eventTimeText } from "../../lib/event-time-text.js";
import { freeStart, itemOfEvent, placeAt } from "../../lib/event-tray-time.js";
import { toneRing } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { Calendar } from "./calendar.js";
import { DayAndTimes, timesLayouts } from "./date-time-picker-times.js";
import { useEventCalendar } from "./event-calendar.js";
import { EventCalendarRowField } from "./event-calendar-row-field.js";
import { IconButton } from "./icon-button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

/** All words that EventTray writes, besides those of the calendar around it. */
export interface EventTrayLabels {
  /** How many there are, behind the name of the list. Default "3 items". */
  count: (count: number) => string;
  /** Stands in place of the items when there are none. Default "Everything is planned". */
  empty: string;
  /** Names the button beside an item that asks for a day and a time. Default "Plan Paint the gate". */
  plan: (title: string) => string;
  /** The button below the day and the time. Default "Put in calendar". */
  place: string;
  /** Stands there when the calendar refuses the time without a reason. Default "Not possible then". */
  refused: string;
  /** Said after that button. Default "Paint the gate, added on Friday 25 December, 10:00 to 11:00". */
  planned: (title: string, when: string) => string;
  /** The promise failed. */
  failed: (title: string) => string;
  /** Tells of the key that takes an event out of the calendar. Default "Press Delete to take it out of the calendar." */
  hint: string;
  /** Said after that. Default "Paint the gate, taken out of the calendar". */
  taken: (title: string) => string;
}

const english: EventTrayLabels = {
  count: (count) => (count === 1 ? "1 item" : `${count} items`),
  empty: "Everything is planned",
  plan: (title) => `Plan ${title}`,
  place: "Put in calendar",
  refused: "Not possible then",
  planned: (title, when) => `${title}, added on ${when}`,
  failed: (title) => `${title} couldn't be saved and was put back`,
  hint: "Press Delete to take it out of the calendar.",
  taken: (title) => `${title}, taken out of the calendar`,
};

/** What came with an event that is taken out of the calendar. */
export interface EventTrayUnplaceDetails<Data = unknown> {
  /** The event without its time, as long as it was: put it among your `items`. */
  item: EventDragItem<Data>;
  /** What ended it: a pointer that was let go, or a key. */
  event: Event;
}

export interface EventTrayOwnProps<Data = unknown> {
  /** What has no time yet. Yours to keep: take one out in the `onEventPlace` of the EventCalendar. */
  items: readonly EventDragItem<Data>[];
  /** Names the list. Default `"To plan"`. */
  label?: string | undefined;
  /**
   * `"column"` stands at the start of what is inside, or above it where the calendar is narrow. `"strip"`
   * runs below it. Default `"column"`.
   */
  side?: "column" | "strip" | undefined;
  /** How much room an item takes. Default `"comfortable"`, and `"compact"` in a small calendar. */
  density?: "comfortable" | "compact" | undefined;
  /** Lets people fold the list. Default `false`. */
  collapsible?: boolean | undefined;
  /** Whether the list is unfolded, when you hold that yourself. */
  open?: boolean | undefined;
  /** Whether it is at first. Default `true`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Runs when an item is pressed. Without this a press asks for a day and a time. */
  onItemPress?:
    | ((item: EventDragItem<Data>, details: { element: HTMLElement; event: Event }) => void)
    | undefined;
  /**
   * Somebody took an event out of the calendar: change your data here. Without this nobody can. What an
   * event takes to be moved, it takes for this too.
   */
  onEventUnplace?:
    | ((event: CalendarEvent<Data>, details: EventTrayUnplaceDetails<Data>) => unknown)
    | undefined;
  /** Draws the inside of an item. */
  renderItem?: ((item: EventDragItem<Data>) => ReactNode) | undefined;
  /** The starts that a drag and the first free time go by, in minutes. Default `15`. */
  snapMinutes?: number | undefined;
  /** Your own words. Those you leave out are English. */
  labels?: { [Name in keyof EventTrayLabels]?: EventTrayLabels[Name] | undefined } | undefined;
  /** What the list stands beside: the EventCalendarContent. */
  children?: ReactNode | undefined;
}

export type EventTrayProps<Data = unknown> = EventTrayOwnProps<Data> &
  Omit<HTMLAttributes<HTMLDivElement>, keyof EventTrayOwnProps>;

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

const eventOf = <Data,>(
  { id, title, tone, data }: EventDragItem<Data>,
  change: EventChange,
): CalendarEvent<Data> => ({ id, title, tone, data, ...change });

/** When an event is, in words. */
function useWhen() {
  const { settings, labels } = useEventCalendar();
  const { timeZone, locale, hourCycle } = settings;
  const { allDay, range } = labels;
  return (event: CalendarEvent) =>
    eventTimeText(event, { timeZone, locale, hourCycle, allDay, range });
}

interface PlanProps<Data> {
  item: EventDragItem<Data>;
  snap: number;
  words: EventTrayLabels;
  onPlan: (change: EventChange, cause: Event) => void;
}

/** The calendar itself says what is possible, by `canDrop`, and so no time is left out. */
const anyTime: Omit<DateTimeRules, "zone"> = {
  ...{ seconds: false, min: null, max: null },
  ...{ isDateDisabled: undefined, isTimeDisabled: undefined },
};

/**
 * Asks for a day, and for a time unless it is as long as whole days. It opens at the first free one. Beside
 * rows of people or things it asks for one of them too, and only what is in that row counts.
 */
function Plan<Data>({ item, snap, words, onPlan }: PlanProps<Data>) {
  const { settings, dragOptions, date, today, events, resources, size } = useEventCalendar<Data>();
  const { timeZone } = settings;
  const whenOf = useWhen();
  const isDays = typeof item.duration === "object";
  const rows = resources?.list ?? [];
  const [resourceId, setResourceId] = useState(
    () => (rows.find(({ id }) => id === item.resourceId) ?? rows[0])?.id ?? item.resourceId,
  );
  const freeOn = (day: PlainDate, row = resourceId) =>
    freeStart(
      rows.length > 0 ? events.filter((event) => event.resourceId === row) : events,
      ...([day, item, { timeZone, now: Date.now(), step: snap }] as const),
    );
  const [start, setStart] = useState<string | null>(() => {
    const day = date && today && date < today ? today : (date ?? today);
    return !day || isDays ? day : freeOn(day);
  });
  /** The time is somebody's own, and no longer the first gap. */
  const [isChosen, setIsChosen] = useState(false);

  const rules = { ...anyTime, zone: timeZone };
  const [day = null, time = null] = start && !isDays ? wallOf(start, rules).split("T") : [];
  /** What the clocks show. In the hour that comes twice it is the first of the two. */
  const setWall = (onDay: PlainDate, atTime: PlainTime) =>
    setStart(valueAt(`${onDay}T${atTime}`, rules, start).value);

  const change = start === null ? null : placeAt({ ...item, resourceId }, start);
  const event = change && eventOf(item, change);
  const answer =
    event &&
    (dragOptions.canDrop?.(event, {
      ...{ reason: "place", from: undefined, events },
      slot: { date: eventSpan(event, timeZone).startDate, resourceId: event.resourceId },
    }) ??
      true);
  return (
    <div data-slot="event-tray-plan" className="flex min-w-0 flex-col gap-3">
      <PopoverTitle className="wrap-anywhere px-1">{words.plan(item.title)}</PopoverTitle>
      {resources && rows.length > 0 && (
        <EventCalendarRowField
          {...{ resources, size }}
          className="px-1"
          value={resourceId ?? ""}
          onValueChange={(row) => {
            setResourceId(row);
            if (day && !isChosen) setStart(freeOn(day, row));
          }}
        />
      )}
      {isDays ? (
        <Calendar
          className="mx-auto"
          value={start}
          onValueChange={(next) => next && setStart(next)}
        />
      ) : (
        <div data-slot="event-tray-times" className="@container w-98 max-w-full">
          <DayAndTimes
            isList
            layout={timesLayouts.narrow}
            {...{ day, time, rules }}
            today={today ?? undefined}
            step={Math.max(15, snap)}
            onDay={(next) => (time ? setWall(next, time) : setStart(freeOn(next)))}
            onTime={(next) => {
              setIsChosen(true);
              if (day) setWall(day, next);
            }}
          />
        </div>
      )}
      <div
        className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 px-1"
        data-slot="event-tray-plan-end"
      >
        <p
          role="status"
          data-slot="event-tray-when"
          data-refused={answer !== true ? "" : undefined}
          className="m-0 min-w-0 flex-1 basis-40 wrap-anywhere text-muted-foreground text-sm data-refused:text-foreground"
        >
          {event && (answer === true ? whenOf(event) : answer || words.refused)}
        </p>
        <Button
          size="sm"
          className="h-auto min-h-8 max-w-full whitespace-normal py-1"
          disabled={answer !== true}
          focusableWhenDisabled
          onClick={(press) => change && onPlan(change, press.nativeEvent)}
        >
          {words.place}
        </Button>
      </div>
    </div>
  );
}

type Source<Data> = ReturnType<UseEventDragReturn<Data>["getSourceProps"]>;

/** All of them stay the same while another item is on its way: a long list isn't drawn at each step. */
interface TrayItemProps<Data>
  extends Pick<EventTrayOwnProps<Data>, "onItemPress" | "renderItem">,
    Pick<Source<Data>, "aria-describedby" | "style"> {
  item: EventDragItem<Data>;
  /** Whether the calendar takes something in. */
  canPlace: boolean;
  /** Hands a press or a key to what useEventDrag has for the item by then. */
  onSource: (item: EventDragItem<Data>, tell: (source: Source<Data>) => void) => void;
  isHeld: boolean;
  isPending: boolean;
  isCompact: boolean;
  contentRef: RefObject<HTMLElement | null>;
  lengthOf: ReturnType<typeof useLength>;
  snap: number;
  words: EventTrayLabels;
  onPlan: (item: EventDragItem<Data>, change: EventChange, cause: Event) => void;
}

const cardClasses = cn(
  "relative flex min-h-8 w-full min-w-0 flex-col justify-center overflow-hidden rounded-(--glowyx-event-tray-radius,--theme(--radius-md)) border border-border bg-card ps-3 pe-2 text-start text-card-foreground shadow-foreground/6 shadow-xs",
  "before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-(--glowyx-tone) forced-colors:before:bg-[CanvasText]",
);

function useLength() {
  const { locale } = useEventCalendar().settings;
  return useCallback(
    ({ duration }: EventDragItem, style: "short" | "long") =>
      duration === undefined
        ? ""
        : typeof duration === "object"
          ? formatDuration(Math.max(1, duration.days), { unit: "day", style, locale })
          : formatDuration(duration, { unit: "minute", units: ["hour", "minute"], style, locale }),
    [locale],
  );
}

function OneItem<Data>({
  item,
  canPlace,
  onSource,
  isHeld,
  isPending,
  isCompact,
  contentRef,
  lengthOf,
  style,
  "aria-describedby": describedBy,
  snap,
  words,
  onItemPress,
  renderItem,
  onPlan,
}: TrayItemProps<Data>) {
  const [isAsking, setIsAsking] = useState(false);
  const card = useRef<HTMLButtonElement>(null);
  const { title, tone = "brand" } = item;
  const short = lengthOf(item, "short");
  const canPlan = canPlace && !isPending;

  const inside = renderItem?.(item) ?? (
    <>
      <span data-slot="event-tray-title" className="wrap-anywhere line-clamp-3 font-medium">
        <bdi>{title}</bdi>
      </span>
      {short && (
        <span
          data-slot="event-tray-length"
          className={cn("text-muted-foreground", isCompact ? "text-[0.6875rem]" : "text-xs")}
        >
          <bdi aria-hidden="true" suppressHydrationWarning>
            {short}
          </bdi>
          <span data-slot="event-tray-note" className="sr-only" suppressHydrationWarning>
            {`, ${lengthOf(item, "long")}`}
          </span>
        </span>
      )}
    </>
  );
  const look = cn(
    cardClasses,
    toneRing[tone],
    isCompact ? "py-1 text-xs leading-4" : "py-2 text-sm leading-5",
    canPlan && "pe-10",
    isPending && "opacity-60",
  );
  if (!canPlace && !onItemPress) {
    return (
      <div data-slot="event-tray-card" className={look}>
        {inside}
      </div>
    );
  }
  return (
    <>
      <button
        ref={card}
        type="button"
        data-slot="event-tray-card"
        data-dragging={isHeld ? "" : undefined}
        data-pending={isPending ? "" : undefined}
        className={cn(
          look,
          "glowyx select-none focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          canPlan ? "cursor-grab" : onItemPress && "cursor-(--glowyx-cursor-action,pointer)",
          // It is in the calendar now.
          "data-dragging:opacity-0",
        )}
        {...(canPlan && {
          style,
          "aria-describedby": describedBy,
          onPointerDown: (down) => onSource(item, (source) => source.onPointerDown?.(down)),
          onKeyDown: (key: KeyboardEvent<HTMLElement>) => {
            if (key.key === " " && !contentRef.current?.querySelector("[data-event-slot]")) {
              // A list of days has nowhere to move it to.
              key.preventDefault();
              setIsAsking(true);
            } else onSource(item, (source) => source.onKeyDown?.(key));
          },
          onKeyUp: (key) => onSource(item, (source) => source.onKeyUp?.(key)),
        })}
        onClick={(press) => {
          if (onItemPress) {
            onItemPress(item, { element: press.currentTarget, event: press.nativeEvent });
          } else if (canPlan) setIsAsking(true);
        }}
      >
        {inside}
      </button>
      {canPlan && (
        <Popover open={isAsking} onOpenChange={setIsAsking}>
          <PopoverTrigger
            render={
              <IconButton
                label={words.plan(title)}
                size="sm"
                className="absolute end-1 top-1/2 -translate-y-1/2 text-muted-foreground in-[[data-slot=event-tray-item]:has(>[data-dragging])]:invisible in-[[data-slot=event-tray-item]:has(>[data-carried])]:invisible"
              />
            }
          >
            <CalendarClockIcon aria-hidden="true" data-slot="event-tray-icon" />
          </PopoverTrigger>
          <PopoverContent size="auto" align="end" finalFocus={card}>
            <Plan
              item={item}
              snap={snap}
              words={words}
              onPlan={(change, cause) => {
                // The focus is in the list when the item leaves it, and goes on to the next.
                card.current?.focus();
                setIsAsking(false);
                onPlan(item, change, cause);
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}
// memo loses the type of the items' data.
const TrayItem = memo(OneItem) as unknown as typeof OneItem;

const layouts = {
  // Beside the calendar the list is as high as it, and scrolls.
  column: {
    root: "@3xl/event-calendar:flex-row",
    // Without a header above them, the corners at the top are the calendar's too.
    list: "[:first-child>&]:rounded-t-xl [:first-child>&]:border-t-0 @3xl/event-calendar:[:first-child>&]:rounded-se-none @3xl/event-calendar:min-h-56 @3xl/event-calendar:w-(--glowyx-event-tray-width,--spacing(60)) @3xl/event-calendar:rounded-es-xl @3xl/event-calendar:border-e @3xl/event-calendar:data-folded:w-11",
    inside: "@3xl/event-calendar:absolute @3xl/event-calendar:inset-0",
    head: "@3xl/event-calendar:in-data-folded:h-full @3xl/event-calendar:in-data-folded:items-start @3xl/event-calendar:in-data-folded:p-1.5 @3xl/event-calendar:in-data-folded:[writing-mode:vertical-rl]",
    items:
      "@3xl/event-calendar:min-h-0 @3xl/event-calendar:flex-1 @3xl/event-calendar:flex-col @3xl/event-calendar:overflow-y-auto @3xl/event-calendar:overflow-x-hidden",
    item: "@3xl/event-calendar:w-full",
    over: "@3xl/event-calendar:sticky @3xl/event-calendar:top-0 @3xl/event-calendar:z-20",
  },
  strip: { root: "", list: "rounded-b-xl", inside: "", head: "", items: "", item: "", over: "" },
};

function TrayWithRef<Data>(
  {
    items,
    label = "To plan",
    side = "column",
    density,
    collapsible = false,
    open: ownOpen,
    defaultOpen = true,
    onOpenChange,
    onItemPress,
    onEventUnplace,
    renderItem,
    snapMinutes = 15,
    labels,
    className,
    children,
    ...props
  }: EventTrayProps<Data>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const words = useMemo<EventTrayLabels>(() => {
    const said = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
    return { ...english, ...Object.fromEntries(said) };
  }, [labels]);
  const calendar = useEventCalendar<Data>();
  const { contentRef, dragOptions, setGuest, settings, range, setDate, size, headingLevel } =
    calendar;
  const { resources } = calendar;
  const { timeZone } = settings;
  const whenOf = useWhen();
  const lengthOf = useLength();
  const { announce, region } = useAnnounce({ delay: 100 });
  const [open, setOpen] = useControllableState({
    value: ownOpen,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const isOpen = open || !collapsible;
  const isCompact = (density ?? (size === "sm" ? "compact" : "comfortable")) === "compact";
  const section = useRef<HTMLElement>(null);
  const titleId = useId();
  const listId = useId();

  // ---- Into the calendar.

  const { onPlace } = dragOptions;
  const own = calendar.events.filter((event) => !guestOf(event));
  const isOwn = ({ id }: CalendarEvent) => own.some((event) => event.id === id);
  const drag = useEventDrag<Data>({ ...dragOptions, events: own, snapMinutes });
  const { preview } = drag;
  /** Given a time in the popover, while their promise is open. */
  const [planned, setPlanned] = useState<readonly CalendarEvent<Data>[]>([]);
  const pending = [...drag.events.filter(({ id }) => id !== preview?.event.id), ...planned].filter(
    (event) => !isOwn(event),
  );
  const pendingKey = pending.map(({ id, start, end }) => `${id} ${start} ${end}`).join("\n");

  // The calendar draws them: the one in the hand, and those that are being saved.
  useIsomorphicLayoutEffect(() => {
    const [first, ...others] = pending;
    if (preview) {
      setGuest(
        asGuest(preview.event, { refused: !preview.allowed, pending: false, others: pending }),
      );
    } else setGuest(first ? asGuest(first, { refused: false, pending: true, others }) : null);
  }, [preview, pendingKey, setGuest]);
  useEffect(() => () => setGuest(null), [setGuest]);

  const onSource = useStableCallback(
    (item: EventDragItem<Data>, tell: (source: Source<Data>) => void) =>
      tell(drag.getSourceProps(item)),
  );
  const onPlan = useStableCallback(
    (item: EventDragItem<Data>, change: EventChange, cause: Event) => {
      const event = eventOf(item, change);
      let isOver = false;
      const settle = () => {
        isOver = true;
        setPlanned((all) => all.filter((other) => other !== event));
      };
      const revert = () => {
        if (isOver) return;
        settle();
        announce(words.failed(item.title));
      };
      const when = whenOf(event);
      const row = resources?.list.find(({ id }) => id === event.resourceId)?.label;
      const place = dragOptions.labels?.at?.(when, row) ?? (row ? `${when}, ${row}` : when);
      announce(words.planned(item.title, place));
      // It would be put where nobody sees it.
      const { startDate } = eventSpan(event, timeZone);
      if (range && (startDate < range.start || startDate > range.end)) setDate(startDate);
      const answer = onPlace?.(item, change, { reason: "place", event: cause, revert });
      if (!isPromise(answer) || isOver) return;
      setPlanned((all) => [...all, event]);
      // The error goes on to whoever listens for those that nobody has caught.
      answer.then(settle, (error: unknown) => {
        revert();
        throw error;
      });
    },
  );

  // ---- Out of it.

  const [over, setOver] = useState<CalendarEvent<Data> | null>(null);
  /** The ids of those that were taken, while their promise is open. */
  const [leaving, setLeaving] = useState<readonly string[]>([]);
  /** Taken out with a key, which leaves the focus nowhere. */
  const wanted = useRef<string | null>(null);
  const forget = () => {
    wanted.current = null;
  };
  const onTake = useStableCallback((event: CalendarEvent, cause: Event) => {
    const taken = event as CalendarEvent<Data>;
    wanted.current = cause.type === "keydown" ? taken.id : null;
    const answer = onEventUnplace?.(taken, { item: itemOfEvent(taken, timeZone), event: cause });
    if (!isPromise(answer)) announce(words.taken(taken.title));
    else {
      setLeaving((all) => [...all, taken.id]);
      const settle = (what: string) => {
        setLeaving((all) => all.filter((id) => id !== taken.id));
        announce(what);
      };
      answer.then(
        () => settle(words.taken(taken.title)),
        (error: unknown) => {
          settle(words.failed(taken.title));
          throw error;
        },
      );
    }
  });
  const takes = onEventUnplace !== undefined;
  const { hint } = words;
  const outlet = useMemo(
    () =>
      takes
        ? {
            ...{ ref: section, hint, onTake, leaving, accepts: () => true },
            onOver: (event: CalendarEvent | null) => setOver(event as CalendarEvent<Data> | null),
          }
        : null,
    [takes, hint, onTake, leaving],
  );
  useEventCalendarOutlet(contentRef, outlet);

  // ---- The focus.

  /** The place of the item that had the focus last. */
  const at = useRef(0);
  const cards = () => [
    ...(section.current?.querySelectorAll<HTMLElement>("button[data-slot=event-tray-card]") ?? []),
  ];
  const itemsKey = items.map(({ id }) => id).join("\n");
  useFocusHandover(section, itemsKey, () => {
    const all = cards();
    return all[Math.min(at.current, all.length - 1)] ?? section.current;
  });
  useIsomorphicLayoutEffect(() => {
    const index = items.findIndex(({ id }) => id === wanted.current);
    if (index < 0) return;
    wanted.current = null;
    const { activeElement, body } = section.current?.ownerDocument ?? {};
    // A grid gives a focus that is lost to a slot. Elsewhere somebody wants it, such as a dialog.
    const isFree = !activeElement || activeElement === body;
    if (!isFree && !contentRef.current?.contains(activeElement)) return;
    (cards()[index] ?? section.current)?.focus();
  });

  // ---- What is seen.

  const layout = layouts[side];
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h3";
  const isPlain = !onPlace && !onItemPress;
  const name = (
    <>
      <span data-slot="event-tray-label" className="min-w-0 wrap-anywhere">
        {label}
      </span>
      <span
        aria-hidden="true"
        data-slot="event-tray-count"
        className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-foreground/10 px-1.5 font-medium text-xs tabular-nums [writing-mode:horizontal-tb]"
      >
        {items.length}
      </span>
      <span data-slot="event-tray-note" className="sr-only">
        {`, ${words.count(items.length)}`}
      </span>
    </>
  );
  const incoming = over && itemOfEvent(over, timeZone);
  const list = (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-slot="event-tray-list"
      data-folded={isOpen ? undefined : ""}
      data-over={over ? "" : undefined}
      className={cn(
        "relative min-w-0 shrink-0 border-border border-t bg-muted/50 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
        "data-over:bg-primary/10 data-over:outline-2 data-over:outline-primary data-over:-outline-offset-2",
        layout.list,
      )}
    >
      <div data-slot="event-tray-inside" className={cn("flex min-w-0 flex-col", layout.inside)}>
        <Heading
          id={titleId}
          data-slot="event-tray-heading"
          className={cn(
            "m-0 flex shrink-0 items-center gap-2 px-3 font-medium",
            isCompact ? "py-1.5 text-xs" : "py-2 text-sm",
            layout.head,
          )}
        >
          {collapsible ? (
            <button
              type="button"
              data-slot="event-tray-fold"
              aria-expanded={isOpen}
              aria-controls={isOpen ? listId : undefined}
              className="-m-1 flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-md p-1 text-start focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
              onClick={() => setOpen(!open)}
            >
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="event-tray-chevron"
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
                  !isOpen && "-rotate-90 rtl:rotate-90",
                )}
              />
              {name}
            </button>
          ) : (
            name
          )}
        </Heading>
        {isOpen && (
          <ul
            id={listId}
            aria-labelledby={titleId}
            // What can't be pressed can't be reached with Tab, and so not be scrolled to.
            tabIndex={isPlain && items.length > 0 ? 0 : undefined}
            data-slot="event-tray-items"
            className={cn(
              "m-0 flex min-w-0 list-none gap-2 overflow-x-auto px-3 pt-1 pb-3 [scrollbar-width:thin]",
              "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
              layout.items,
            )}
          >
            {incoming && (
              <li
                aria-hidden="true"
                data-slot="event-tray-incoming"
                className={cn("w-52 shrink-0", layout.item, layout.over)}
              >
                <div
                  data-slot="event-tray-card"
                  className={cn(
                    cardClasses,
                    toneRing[incoming.tone ?? "brand"],
                    isCompact ? "py-1 text-xs leading-4" : "py-2 text-sm leading-5",
                    "border-primary shadow-lg",
                  )}
                >
                  <span
                    data-slot="event-tray-title"
                    className="wrap-anywhere line-clamp-3 font-medium"
                  >
                    <bdi>{incoming.title}</bdi>
                  </span>
                  <span data-slot="event-tray-length" className="text-muted-foreground text-xs">
                    <bdi>{lengthOf(incoming, "short")}</bdi>
                  </span>
                </div>
              </li>
            )}
            {items.length === 0 && !incoming && (
              <li
                data-slot="event-tray-empty"
                className="flex min-h-8 items-center py-1 text-muted-foreground text-sm"
              >
                {words.empty}
              </li>
            )}
            {items.map((item, index) => {
              const isPending = pending.some(({ id }) => id === item.id);
              const source = onPlace && drag.getSourceProps(item);
              return (
                <li
                  key={item.id}
                  data-slot="event-tray-item"
                  onFocus={() => {
                    at.current = index;
                  }}
                  className={cn(
                    "relative w-52 shrink-0 before:absolute before:inset-0 before:hidden before:rounded-md before:border before:border-muted-foreground/50 before:border-dashed",
                    // Its place, while it is held here or stands in the calendar.
                    "has-[>[data-dragging]]:before:block has-[>[data-carried]]:before:block",
                    layout.item,
                  )}
                >
                  <TrayItem
                    item={item}
                    canPlace={onPlace !== undefined}
                    onSource={onSource}
                    isHeld={source?.["data-dragging"] !== undefined}
                    aria-describedby={source?.["aria-describedby"]}
                    style={source?.style}
                    isPending={isPending}
                    isCompact={isCompact}
                    contentRef={contentRef}
                    lengthOf={lengthOf}
                    snap={snapMinutes}
                    words={words}
                    onItemPress={onItemPress}
                    renderItem={renderItem}
                    onPlan={onPlan}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {drag.region}
      {region}
    </section>
  );
  return (
    <div
      ref={ref}
      data-slot="event-tray"
      data-side={side}
      data-density={isCompact ? "compact" : "comfortable"}
      className={cn("flex min-w-0 flex-col", layout.root, className)}
      {...props}
    >
      {side === "column" && list}
      {children && (
        <div
          data-slot="event-tray-beside"
          className="min-w-0 flex-1"
          // Whoever goes on in the calendar keeps the focus there, however late the item comes.
          onKeyDownCapture={forget}
          onPointerDownCapture={forget}
        >
          {children}
        </div>
      )}
      {side === "strip" && list}
    </div>
  );
}

/**
 * A list of what has no time yet, inside an EventCalendar and round its content. People drag an item to
 * its place, move it there with the arrow keys, or are asked for a day and a time. Every other prop and
 * `ref` go to the element round both.
 */
// forwardRef loses the type of the items' data, which the functions are given.
export const EventTray = forwardRef(TrayWithRef) as unknown as <Data = unknown>(
  props: EventTrayProps<Data> & RefAttributes<HTMLDivElement>,
) => ReactElement;
