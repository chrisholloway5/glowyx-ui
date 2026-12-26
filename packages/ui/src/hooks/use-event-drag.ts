"use client";

import {
  createElement,
  Fragment,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  drawEvent,
  type EventChange,
  type EventDragItem,
  type EventDragRules,
  type EventSlot,
  type EventSpot,
  type EventStep,
  firstSpot,
  moveEvent,
  placeItem,
  resizeEvent,
  spotOf,
  stepSpot,
  stretchEvent,
} from "../lib/event-drag-math.js";
import { type CalendarEvent, eventSpan } from "../lib/event-layout.js";
import { eventTimeText } from "../lib/event-time-text.js";
import { isApple } from "../lib/hotkey.js";
import { toWallTime } from "../lib/time-zone.js";
import { useAnnounce } from "./use-announce.js";
import { useAttach } from "./use-attach.js";
import { type DateSettings, useDateSettings } from "./use-date-settings.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export type { EventChange, EventDragItem, EventSlot };

/** What is done with an event: moved, stretched, drawn anew, or brought in from outside. */
export type EventDragReason = "move" | "resize" | "create" | "place";

/** All words that useEventDrag writes, most of them for screen readers. `when` is a day with its times. */
export interface EventDragLabels {
  /** The title of an event while it is being drawn. Default "New event". */
  newEvent: string;
  /** Default "all day". */
  allDay: string;
  /** What describes an event that can be moved. Default "Press Space to move it.". */
  hint: string;
  pickedUp: (title: string) => string;
  /** After a step. Default "Friday 25 December, 10:15 to 11:15, Room 2". */
  at: (when: string, resource: string | undefined) => string;
  /** Where a step goes no further. Default "Can't go further". */
  limit: string;
  /** Where it can't be put down. */
  refused: (when: string, why: string | undefined) => string;
  /** Default "Team lunch, moved to Friday 25 December, 10:15 to 11:15". */
  dropped: (title: string, when: string, reason: EventDragReason) => string;
  /** Called off. Default "Team lunch, put back". */
  canceled: (title: string) => string;
  /** The promise failed. */
  failed: (title: string) => string;
}

export interface EventDropDetails<Data = unknown> {
  reason: EventDragReason;
  /** The slot it would be put in. */
  slot: EventSlot;
  /** The event as it is now. Not there for a new one. */
  from: CalendarEvent<Data> | undefined;
  /**
   * What has its time by now: your events, and those that are being saved once more in their new place.
   * Nobody knows yet which of the two it will be, so nothing else should get either.
   */
  events: readonly CalendarEvent<Data>[];
}

export interface EventCommitDetails<Reason extends EventDragReason = EventDragReason> {
  reason: Reason;
  /** What ended it: a pointer that was let go, or a key. */
  event: Event;
  /** Takes it back and says so, as a promise does that fails. */
  revert: () => void;
}

/** What an event is about to become. */
export interface EventDragPreview<Data = unknown> {
  /** The event at its new place. */
  event: CalendarEvent<Data>;
  /** The event as it is now. `undefined` for one that is new. */
  from: CalendarEvent<Data> | undefined;
  reason: EventDragReason;
  /** `false` where `canDrop` refuses it. */
  allowed: boolean;
  /** It was let go, and the promise is still open. */
  pending: boolean;
}

export interface UseEventDragOptions<Data = unknown>
  extends Pick<DateSettings, "locale" | "timeZone" | "hourCycle"> {
  /** The events. The hook changes none of them: do so in `onCommit`. */
  events: readonly CalendarEvent<Data>[];
  /** The element with the slots in it. */
  gridRef: RefObject<HTMLElement | null>;
  /** Starts and ends are put on multiples of so many minutes. Default `15`. */
  snapMinutes?: number | undefined;
  /** Which events can be moved and stretched. One that is `readOnly` never can. Default: all others. */
  canMove?: ((event: CalendarEvent<Data>) => boolean) | undefined;
  /** Asked with the event as it would be. `false`, or the reason in words, refuses the place. */
  canDrop?:
    | ((event: CalendarEvent<Data>, details: EventDropDetails<Data>) => boolean | string)
    | undefined;
  /**
   * An event was moved or stretched: change your data here. While a promise is open, the event stays
   * in its new place. When it fails, the event goes back. Without this nothing can be moved.
   */
  onCommit?:
    | ((
        event: CalendarEvent<Data>,
        change: EventChange,
        details: EventCommitDetails<"move" | "resize">,
      ) => unknown)
    | undefined;
  /** Somebody drew a new event in an empty place. Without this nobody can. */
  onCreate?: ((change: EventChange, details: EventCommitDetails<"create">) => unknown) | undefined;
  /** An item from outside was put down, see `getSourceProps`. */
  onPlace?:
    | ((
        item: EventDragItem<Data>,
        change: EventChange,
        details: EventCommitDetails<"place">,
      ) => unknown)
    | undefined;
  /** What people call a resource, for screen readers. */
  resourceLabel?: ((resourceId: string) => string | undefined) | undefined;
  /** The words, for another language. */
  labels?: { [Name in keyof EventDragLabels]?: EventDragLabels[Name] | undefined } | undefined;
}

type ElementProps = HTMLAttributes<HTMLElement>;

export type EventDragEventProps = Pick<
  ElementProps,
  "onPointerDown" | "onKeyDown" | "onKeyUp" | "aria-describedby" | "style"
> & {
  "data-event-id": string;
  /** There while it is on its way. */
  "data-dragging": "" | undefined;
  /** There where it can't be put down. */
  "data-refused": "" | undefined;
  /** There while the promise is open. */
  "data-pending": "" | undefined;
};

export interface UseEventDragReturn<Data = unknown> {
  /** The events to draw: yours, with those that are on their way already in their new place. */
  events: readonly CalendarEvent<Data>[];
  /** What is on its way under a pointer or the keys, or `null`. */
  preview: EventDragPreview<Data> | null;
  /** `"pending"` while a promise is open and nothing else is on its way. */
  status: "idle" | "dragging" | "pending";
  /** For the element of an event, which should be a button. */
  getEventProps: (event: CalendarEvent<Data>) => EventDragEventProps;
  /** For an edge of an event, inside its element. It is `hidden` on one that can't be stretched. */
  getHandleProps: (
    event: CalendarEvent<Data>,
    edge: "start" | "end",
  ) => Pick<ElementProps, "onPointerDown" | "aria-hidden" | "hidden">;
  /** For the element of a slot. The events may stand in it or over it. */
  getSlotProps: (
    slot: EventSlot,
  ) => Pick<ElementProps, "onPointerDown"> & { "data-event-slot": string };
  /** For something outside the grid that can be dragged into it. It should be a button. */
  getSourceProps: (item: EventDragItem<Data>) => Pick<
    ElementProps,
    "onPointerDown" | "onKeyDown" | "onKeyUp" | "aria-describedby" | "style"
  > & {
    "data-dragging": "" | undefined;
  };
  /**
   * Draws a new event from the keyboard: it begins at a minute of the slot, the arrows move it, with
   * Shift they stretch it, and Enter hands it to `onCreate`.
   */
  startCreate: (slot: EventSlot, minute?: number) => void;
  /** Can't be seen: it tells screen readers what happens. Render it once, always. */
  region: ReactNode;
}

const english = {
  newEvent: "New event",
  allDay: "all day",
  hint: "Press Space to move it.",
  pickedUp: (title) =>
    `${title}, picked up. The arrow keys move it, with Shift they move its end. Enter puts it down, Escape puts it back.`,
  at: (when, resource) => (resource ? `${when}, ${resource}` : when),
  limit: "Can't go further",
  refused: (when, why) => (why ? `${why}: ${when}` : `Not possible: ${when}`),
  dropped: (title, when, reason) =>
    reason === "create" || reason === "place"
      ? `${title}, added on ${when}`
      : `${title}, moved to ${when}`,
  canceled: (title) => `${title}, put back`,
  failed: (title) => `${title} couldn't be saved and was put back`,
} satisfies EventDragLabels;

/** Safari marks the text and opens a menu for a finger that rests. */
const still = {
  WebkitTouchCallout: "none",
  WebkitUserSelect: "none",
  userSelect: "none",
} as const;

/** How far a mouse goes, and a finger may wander, in px, before it means something. */
const FAR = 4;
const WANDER = 10;
/** How long a finger rests before it takes hold of something, in ms. */
const REST = 250;
/** So near to an edge, in px, a box scrolls, and by so much in a frame at the most. */
const EDGE = 40;
const FASTEST = 14;

const SLOT = "data-event-slot";
const steps: Record<string, [ltr: EventStep, rtl: EventStep]> = {
  ArrowUp: ["up", "up"],
  ArrowDown: ["down", "down"],
  ArrowLeft: ["back", "forward"],
  ArrowRight: ["forward", "back"],
};

/** Presses that took hold of something. The same event goes on to the slot around it, which stays. */
const taken = new WeakSet<Event>();

/** What a press or a key has taken hold of. */
interface Subject<Data> {
  reason: EventDragReason;
  title: string;
  /** The event as it was. */
  from?: CalendarEvent<Data> | undefined;
  item?: EventDragItem<Data> | undefined;
  /** What it would be at a spot, or `null` where it can't be. */
  changeAt: (spot: EventSpot) => EventChange | null;
}

interface Run<Data> {
  subject: Subject<Data>;
  spot: EventSpot | null;
  result: EventDragPreview<Data> | null;
  why: string | undefined;
  byKeys: boolean;
  /** What had the focus, to go back to. */
  source?: HTMLElement | undefined;
  /** Takes away the listeners. */
  stop: () => void;
}

const readSlot = (element: Element) => JSON.parse(element.getAttribute(SLOT) ?? "") as EventSlot;
const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

const distance = (x: number, y: number, { left, right, top, bottom }: DOMRect) =>
  Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));

/** The slot at a point of the window, or the nearest one. */
function spotAt(grid: HTMLElement, x: number, y: number): EventSpot | null {
  const root = grid.getRootNode() as Document;
  const isSlot = (element: Element) => element.hasAttribute(SLOT) && grid.contains(element);
  // The browser knows what is there, also after scrolling. Between two slots it names none.
  let found = root.elementsFromPoint?.(x, y).find(isSlot);
  if (!found) {
    let nearest = Number.POSITIVE_INFINITY;
    for (const element of grid.querySelectorAll(`[${SLOT}]`)) {
      const far = distance(x, y, element.getBoundingClientRect());
      if (far < nearest) [nearest, found] = [far, element];
    }
  }
  if (!found) return null;
  const slot = readSlot(found);
  const { startMinute, endMinute, orientation } = slot;
  if (startMinute === undefined || endMinute === undefined) return { slot, minute: null };
  const { left, right, top, width, height } = found.getBoundingClientRect();
  const part =
    orientation === "horizontal"
      ? (isRtl(found) ? right - x : x - left) / width
      : (y - top) / height;
  const inside = Math.min(1, Math.max(0, part || 0));
  return { slot, minute: startMinute + inside * (endMinute - startMinute) };
}

/** What scrolls around an element, from the inside out. */
function scrollersOf(element: Element): Element[] {
  const page = element.ownerDocument.scrollingElement;
  const found: Element[] = [];
  for (let at: Element | null = element; at; at = at.parentElement) {
    if (at === page || at === element.ownerDocument.body) continue;
    const { overflowX, overflowY } = getComputedStyle(at);
    if (/auto|scroll/.test(overflowX + overflowY)) found.push(at);
  }
  return page ? [...found, page] : found;
}

/** Scrolls the innermost box that can still go the way the pointer has come, when it is near an edge. */
function roll(
  scrollers: readonly Element[],
  at: { x: number; y: number },
  start: { x: number; y: number },
): boolean {
  let moved = false;
  for (const axis of ["x", "y"] as const) {
    for (const box of scrollers) {
      const isPage = box === box.ownerDocument.scrollingElement;
      const rect = box.getBoundingClientRect();
      const low = isPage ? 0 : axis === "x" ? rect.left : rect.top;
      const size = axis === "x" ? box.clientWidth : box.clientHeight;
      const edge = Math.min(EDGE, size / 4);
      const before = low + edge - at[axis];
      const by = Math.max(before, at[axis] - (low + size - edge));
      const way = by === before ? -1 : 1;
      if (by <= 0 || Math.sign(at[axis] - start[axis]) !== way) continue;
      const key = axis === "x" ? "scrollLeft" : "scrollTop";
      const was = box[key];
      const speed = Math.ceil(Math.min(1, by / edge) * FASTEST) * way;
      box.scrollBy?.({ [axis === "x" ? "left" : "top"]: speed, behavior: "instant" });
      if (box[key] === was) continue;
      moved = true;
      break;
    }
  }
  return moved;
}

/** Eats the click that follows a drag, which would open the event. After Escape the button is still down. */
function swallowClick(view: Window, isUp: boolean): void {
  let timer: number | undefined;
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const stop = () => {
    view.clearTimeout(timer);
    view.removeEventListener("click", swallow, true);
    view.removeEventListener("pointerup", wait, true);
    view.removeEventListener("pointerdown", stop, true);
  };
  // The click comes right after, but not in the same breath in every browser.
  const wait = () => {
    timer = view.setTimeout(stop, 50);
  };
  view.addEventListener("click", swallow, true);
  // Another press: the button came up where nobody heard it.
  view.addEventListener("pointerdown", stop, true);
  if (isUp) wait();
  else view.addEventListener("pointerup", wait, true);
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

/** A moment that says where in the world its hours are counted: only such a one can be in the second of two equal hours. */
const isZoned = (text: string) => /(?:Z|[+-]\d\d:\d\d)$/i.test(text);

/**
 * Lets people move, stretch and draw the events of a calendar: with a mouse, a pen, a finger that
 * rests for a moment, or the keyboard. You draw the grid and the events and keep the data. The hook
 * says where an event would stand, and tells you once when it is put down.
 */
export function useEventDrag<Data = unknown>(
  options: UseEventDragOptions<Data>,
): UseEventDragReturn<Data> {
  const { events, gridRef, onCommit, onCreate, onPlace } = options;
  const {
    locale,
    timeZone,
    hourCycle,
    labels: words,
  } = useDateSettings({
    locale: options.locale,
    timeZone: options.timeZone,
    hourCycle: options.hourCycle,
  });
  const snap = Math.min(Math.max(options.snapMinutes ?? 15, 1), 1440);
  const rules: EventDragRules = { snap, zone: timeZone };
  const said = Object.entries(options.labels ?? {}).filter(([, word]) => word !== undefined);
  const labels: EventDragLabels = { ...english, ...Object.fromEntries(said) };

  const id = useId();
  const { announce, region } = useAnnounce({ delay: 100 });
  const [preview, setPreview] = useState<EventDragPreview<Data> | null>(null);
  const [waiting, setWaiting] = useState<readonly EventDragPreview<Data>[]>([]);
  const run = useRef<Run<Data> | null>(null);
  const count = useRef(0);
  /** The event that the keys moved: drawn elsewhere, it is another element, without the focus. */
  const held = useRef<string | null>(null);

  const isWaiting = (event: CalendarEvent) => waiting.some((other) => other.event.id === event.id);
  const canMove = (event: CalendarEvent<Data>) =>
    onCommit !== undefined &&
    !event.readOnly &&
    !isWaiting(event) &&
    events.some((own) => own.id === event.id) &&
    (options.canMove?.(event) ?? true);

  const whenOf = (event: CalendarEvent) =>
    eventTimeText(event, {
      ...{ locale, timeZone, hourCycle },
      allDay: labels.allDay,
      range: words.range,
    });
  const placeOf = (event: CalendarEvent) => {
    const resource = event.resourceId && options.resourceLabel?.(event.resourceId);
    return labels.at(whenOf(event), resource || undefined);
  };

  const slotsNow = () => [...(gridRef.current?.querySelectorAll(`[${SLOT}]`) ?? [])].map(readSlot);

  // ---- One run, from taking hold to letting go.

  /** Whether it can be where it is now. Asked at each step, and again when others change or it is let go. */
  const ask = (now: Run<Data>, event: CalendarEvent<Data>, slot: EventSlot): boolean => {
    const { reason, from } = now.subject;
    const all = [...events, ...waiting.map((other) => other.event)];
    const answer = options.canDrop?.(event, { reason, slot, from, events: all }) ?? true;
    now.why = typeof answer === "string" ? answer : undefined;
    return answer === true;
  };
  /** Somebody else may have been quicker. Says whether the answer is still the same. */
  const askAgain = (now: Run<Data>): boolean => {
    if (!now.result || !now.spot) return true;
    const allowed = ask(now, now.result.event, now.spot.slot);
    if (allowed === now.result.allowed) return true;
    now.result = { ...now.result, allowed };
    return false;
  };

  /** Shows the subject at another place. Says whether anything has changed. */
  const show = (now: Run<Data>, spot: EventSpot, change: EventChange | null): boolean => {
    const { subject, result: last } = now;
    now.spot = spot;
    if (!change) return false;
    if (
      last?.event.start === change.start &&
      last.event.end === change.end &&
      last.event.resourceId === change.resourceId
    ) {
      return false;
    }
    const { from, item, reason, title } = subject;
    const base: CalendarEvent<Data> = from ?? {
      id: item?.id ?? last?.event.id ?? `${id}-${count.current++}`,
      title,
      ...change,
      ...(item && { tone: item.tone, data: item.data }),
    };
    const event = { ...base, ...change };
    const allowed = ask(now, event, spot.slot);
    now.result = { event, from, reason, allowed, pending: false };
    setPreview(now.result);
    return true;
  };

  const end = (now: Run<Data>) => {
    run.current = null;
    now.stop();
    setPreview(null);
  };

  const cancel = (quiet = false) => {
    const now = run.current;
    if (!now) return;
    end(now);
    if (!quiet) announce(labels.canceled(now.subject.title));
    if (!now.byKeys) return;
    held.current = now.subject.from?.id ?? null;
    now.source?.focus({ preventScroll: true });
  };

  const isUnchanged = ({ event, from }: EventDragPreview<Data>) => {
    if (!from || event.resourceId !== from.resourceId) return false;
    const [a, b] = [event, from].map((it) => {
      const { startDate, startMinute, minutes, allDay } = eventSpan(it, timeZone);
      // In the night in which the clocks go back, 02:00 comes twice.
      const moment = isZoned(it.start) ? Date.parse(it.start) : "";
      return `${startDate} ${startMinute} ${minutes} ${allDay} ${moment}`;
    });
    return a === b;
  };

  const drop = (cause: Event) => {
    const now = run.current;
    if (!now) return;
    if (!askAgain(now)) setPreview(now.result);
    const { result, subject } = now;
    if (!result || isUnchanged(result)) {
      cancel(!now.byKeys);
      return;
    }
    const place = placeOf(result.event);
    if (!result.allowed) {
      // With the keys one goes on from here. A pointer has let go.
      if (!now.byKeys) end(now);
      announce(labels.refused(place, now.why));
      return;
    }
    end(now);
    held.current = now.byKeys && subject.reason !== "place" ? result.event.id : null;

    const { event, from } = result;
    const { start, end: until, resourceId } = event;
    const change: EventChange = { start, end: until, resourceId };
    const { title } = subject;
    const open: EventDragPreview<Data> = { ...result, pending: true };
    let isOver = false;
    const settle = () => {
      isOver = true;
      setWaiting((all) => all.filter((other) => other !== open));
    };
    const revert = () => {
      if (isOver) return;
      settle();
      announce(labels.failed(title));
    };
    const details = <Reason extends EventDragReason>(reason: Reason) => ({
      reason,
      event: cause,
      revert,
    });

    announce(labels.dropped(title, place, subject.reason));
    let answer: unknown;
    if (from) {
      const isStretched =
        subject.reason === "resize" ||
        (start === from.start && until !== from.end && resourceId === from.resourceId);
      answer = onCommit?.(from, change, details(isStretched ? "resize" : "move"));
    } else if (subject.item) {
      answer = onPlace?.(subject.item, change, details("place"));
      if (now.byKeys) now.source?.focus({ preventScroll: true });
    } else answer = onCreate?.(change, details("create"));

    if (!isPromise(answer) || isOver) return;
    setWaiting((all) => [...all, open]);
    // The error goes on to whoever listens for those that nobody has caught.
    answer.then(settle, (error: unknown) => {
      revert();
      throw error;
    });
  };

  // Listeners outlive the render that set them.
  const showNow = useStableCallback((spot: EventSpot) => {
    const now = run.current;
    if (now) show(now, spot, now.subject.changeAt(spot));
  });
  const dropNow = useStableCallback(drop);
  const cancelNow = useStableCallback(cancel);

  // ---- With a pointer.

  const press = (
    event: ReactPointerEvent<HTMLElement>,
    subjectAt: (spot: EventSpot | null) => Subject<Data> | null,
    source?: HTMLElement,
  ) => {
    const down = event.nativeEvent;
    if (event.button !== 0 || !down.isPrimary || run.current || taken.has(down)) return;
    // This opens the menu of the right button there.
    if (event.ctrlKey && isApple()) return;
    const grid = gridRef.current;
    if (!grid) return;
    taken.add(down);
    const view = grid.ownerDocument.defaultView ?? window;
    const target = event.target as HTMLElement;
    const { pointerId } = down;
    const start = { x: down.clientX, y: down.clientY };
    let at = start;
    const first = source ? null : spotAt(grid, start.x, start.y);
    /** A finger may want to scroll. */
    const waits = down.pointerType !== "mouse";
    let isRunning = false;
    let frame = 0;

    const update = () => {
      const now = run.current;
      if (!now) return;
      const box = grid.getBoundingClientRect();
      const isOutside = at.x < box.left || at.x > box.right || at.y < box.top || at.y > box.bottom;
      if (source) {
        const [x, y] = [at.x - start.x, at.y - start.y];
        source.style.transform = isOutside ? `translate(${x}px, ${y}px)` : "";
        // For what stands around it: a style in a `:has()` would cost the page a look at each step.
        source.toggleAttribute("data-carried", isOutside);
        if (isOutside) {
          now.result = null;
          setPreview(null);
          return;
        }
      }
      // An event stays in the grid, and at the edge of what can be seen of it.
      const inside = (value: number, low: number, high: number) =>
        Math.min(Math.max(value, low + 1), high - 1);
      const x = inside(at.x, Math.max(box.left, 0), Math.min(box.right, view.innerWidth));
      const y = inside(at.y, Math.max(box.top, 0), Math.min(box.bottom, view.innerHeight));
      const spot = spotAt(grid, x, y);
      if (spot) showNow(spot);
    };

    const begin = () => {
      view.clearTimeout(timer);
      const subject = subjectAt(first);
      if (!subject) {
        stop();
        return;
      }
      isRunning = true;
      run.current = { subject, spot: first, result: null, why: undefined, byKeys: false, stop };
      // Also over a frame and outside the window. On the grid, since the event may be drawn anew.
      grid.setPointerCapture?.(pointerId);
      grid.style.cursor = "grabbing";
      if (source) source.style.zIndex = "50";
      const scrollers = scrollersOf(grid.querySelector(`[${SLOT}]`) ?? grid);
      const go = () => {
        frame = view.requestAnimationFrame(go);
        if (run.current?.result && roll(scrollers, at, start)) update();
      };
      frame = view.requestAnimationFrame(go);
      update();
    };
    const stop = () => {
      view.clearTimeout(timer);
      view.cancelAnimationFrame(frame);
      for (const [type, listener] of listeners) {
        view.removeEventListener(type, listener, { capture: true });
      }
      target.removeEventListener("touchmove", hold);
      if (!isRunning) return;
      isRunning = false;
      grid.style.cursor = "";
      if (source) {
        source.style.transform = source.style.zIndex = "";
        source.removeAttribute("data-carried");
      }
      if (grid.hasPointerCapture?.(pointerId)) grid.releasePointerCapture(pointerId);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      // Let go where nobody saw it.
      if (event.pointerType === "mouse" && !(event.buttons & 1)) {
        lose(event);
        return;
      }
      at = { x: event.clientX, y: event.clientY };
      const far = Math.hypot(at.x - start.x, at.y - start.y);
      if (isRunning) update();
      else if (waits) {
        if (far > WANDER) stop();
      } else if (far >= FAR) begin();
    };
    const lift = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (!isRunning) {
        stop();
        return;
      }
      swallowClick(view, true);
      dropNow(event);
    };
    const lose = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (isRunning) {
        swallowClick(view, true);
        cancelNow();
      } else stop();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || !isRunning) return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      swallowClick(view, false);
      cancelNow();
    };
    const hold = (event: Event) => {
      if (isRunning && event.cancelable) event.preventDefault();
    };
    const prevent = (event: Event) => event.preventDefault();
    const listeners = [
      ["pointermove", move],
      ["pointerup", lift],
      ["pointercancel", lose],
      ["keydown", key],
      ["dragstart", prevent],
      ["selectstart", prevent],
      ...(waits ? [["contextmenu", prevent]] : []),
    ] as [string, EventListener][];
    for (const [type, listener] of listeners) {
      view.addEventListener(type, listener, { capture: true });
    }
    // Here too: what the finger touched may be gone from the page, and its moves reach nobody else.
    target.addEventListener("touchmove", hold, { passive: false });
    const timer = waits ? view.setTimeout(begin, REST) : undefined;
    pressed.current = () => (isRunning ? cancelNow(true) : stop());
  };
  /** Ends a press that isn't a drag yet, for when the component goes. */
  const pressed = useRef<(() => void) | undefined>(undefined);

  // The browser asks before a finger moves whether anybody may want to stop it, so the grid has to say
  // so before a drag begins.
  const [holdTouch] = useState(() => (grid: HTMLElement) => {
    const hold = (event: Event) => {
      if (run.current && !run.current.byKeys && event.cancelable) event.preventDefault();
    };
    grid.addEventListener("touchmove", hold, { passive: false });
    return () => grid.removeEventListener("touchmove", hold);
  });
  // Also on a grid that comes later, once there is something to draw.
  useAttach(gridRef, holdTouch);
  useEffect(
    () => () => {
      pressed.current?.();
      run.current?.stop();
      run.current = null;
    },
    [],
  );

  // ---- With the keys.

  const step = (now: Run<Data>, key: string, isStretch: boolean) => {
    const grid = gridRef.current;
    const [ltr, rtl] = steps[key] as [EventStep, EventStep];
    if (!grid || !now.spot || !now.result) return;
    const way = isRtl(grid) ? rtl : ltr;
    const { event } = now.result;
    const slots = slotsNow();
    const { allDay } = eventSpan(event, timeZone);
    const next = isStretch
      ? now.spot
      : stepSpot(slots, now.spot, way, allDay ? 1440 : snap, isZoned(event.start));
    const change =
      next &&
      (isStretch
        ? stretchEvent(slots, event, now.spot, way, rules)
        : moveEvent(event, now.spot, next, rules));
    if (!next || !change || !show(now, next, change)) {
      announce(labels.limit);
      return;
    }
    const { allowed } = now.result;
    const place = placeOf(now.result.event);
    announce(allowed ? place : labels.refused(place, now.why));
  };

  /** The element of the event that the keys are on. A long one has several. */
  const findHeld = () => {
    const wanted = run.current?.byKeys ? run.current.result?.event.id : held.current;
    if (!wanted) return undefined;
    const all = gridRef.current?.querySelectorAll<HTMLElement>("[data-event-id]") ?? [];
    return [...all].find((element) => element.dataset.eventId === wanted);
  };
  const activeNow = () =>
    (gridRef.current?.getRootNode() as Document | undefined)?.activeElement ?? null;

  const onKey = useStableCallback((event: KeyboardEvent) => {
    const now = run.current;
    if (!now || event.isComposing) return;
    const active = activeNow();
    const isLost = !active || active === active.ownerDocument.body;
    if (event.key === "Tab" || !(isLost || active === findHeld() || active === now.source)) {
      cancel();
      return;
    }
    const isDrop = event.key === "Enter" || event.key === " ";
    if (!isDrop && event.key !== "Escape" && !steps[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    if (steps[event.key]) step(now, event.key, event.shiftKey);
    else if (!event.repeat) {
      if (isDrop) drop(event);
      else cancel();
    }
  });

  const pickUp = (
    subject: Subject<Data>,
    spot: EventSpot | null,
    change: EventChange | null,
    source?: HTMLElement,
  ) => {
    const view = gridRef.current?.ownerDocument.defaultView;
    if (!view || !spot || !change || run.current) return;
    const leave = () => cancelNow();
    const now: Run<Data> = {
      ...{ subject, spot, result: null, why: undefined, byKeys: true, source },
      stop: () => {
        view.removeEventListener("keydown", onKey, true);
        view.removeEventListener("pointerdown", leave, true);
      },
    };
    view.addEventListener("keydown", onKey, true);
    view.addEventListener("pointerdown", leave, true);
    run.current = now;
    show(now, spot, change);
    announce(labels.pickedUp(subject.title));
  };

  /** The last place that the keys have brought into view. */
  const seen = useRef<EventDragPreview<Data> | null>(null);
  // The event may be another element after each step, in another column. The focus goes with it.
  useIsomorphicLayoutEffect(() => {
    const now = run.current;
    const element = findHeld();
    const active = activeNow();
    let isNew = false;
    if (element && element !== active) {
      const isFree = !active || active === active.ownerDocument.body || active === now?.source;
      // An empty slot that began a new event, or the piece of the event where it was.
      if (isFree || (now?.byKeys && gridRef.current?.contains(active))) {
        element.focus({ preventScroll: true });
        isNew = true;
      }
    }
    if (now?.byKeys && now.result !== seen.current) {
      seen.current = now.result;
      isNew = true;
    }
    if (isNew) element?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    if (!now && waiting.length === 0) held.current = null;
  });

  useIsomorphicLayoutEffect(() => {
    if (run.current && !askAgain(run.current)) setPreview(run.current.result);
  }, [events]);

  // Somebody else took the event away.
  const lost = preview?.from && !events.some(({ id }) => id === preview.from?.id);
  useEffect(() => {
    if (lost) cancelNow();
  }, [lost, cancelNow]);

  // ---- What goes on the elements.

  const mover = (event: CalendarEvent<Data>, from: EventSpot | null): Subject<Data> => ({
    ...{ reason: "move", title: event.title, from: event },
    changeAt: (spot) => (from ? moveEvent(event, from, spot, rules) : null),
  });
  const describedBy = `${id}-hint`;
  /** The one you gave, and not the copy that is drawn at its new place. */
  const ownOf = (event: CalendarEvent<Data>) => events.find(({ id }) => id === event.id) ?? event;
  const onKeyUp = (event: ReactKeyboardEvent<HTMLElement>) => {
    // Firefox presses the button when Space is let go, whatever was done about the key going down.
    if (event.key === " " && event.target === event.currentTarget) event.preventDefault();
  };
  const isPickUp = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== " " || event.target !== event.currentTarget || event.repeat) return false;
    event.preventDefault();
    return !run.current;
  };

  const shown = [...waiting, ...(preview ? [preview] : [])];
  const drawn = [
    ...events.map((event) => {
      const now = shown.find((other) => other.from?.id === event.id)?.event;
      return now ? { ...event, start: now.start, end: now.end, resourceId: now.resourceId } : event;
    }),
    // One that was brought in may be in your data before its promise is through.
    ...shown
      .filter(({ from, event }) => !from && !events.some(({ id }) => id === event.id))
      .map(({ event }) => event),
  ];

  return {
    events: drawn,
    preview,
    status: preview ? "dragging" : waiting.length > 0 ? "pending" : "idle",
    getEventProps: (event) => {
      const isOwn = preview?.event.id === event.id;
      const state = {
        "data-event-id": event.id,
        "data-dragging": isOwn ? ("" as const) : undefined,
        "data-refused": isOwn && !preview?.allowed ? ("" as const) : undefined,
        "data-pending": isWaiting(event) ? ("" as const) : undefined,
      };
      if (!canMove(event)) return state;
      const own = ownOf(event);
      return {
        ...state,
        "aria-describedby": describedBy,
        onPointerDown: (down) => press(down, (from) => mover(own, from)),
        onKeyDown: (key) => {
          if (!isPickUp(key)) return;
          const spot = spotOf(slotsNow(), own, timeZone);
          const { start, end, resourceId } = own;
          pickUp(mover(own, spot), spot, { start, end, resourceId });
        },
        onKeyUp,
        style: still,
      };
    },
    getHandleProps: (event, edge) => {
      if (!canMove(event)) return { "aria-hidden": true, hidden: true };
      const own = ownOf(event);
      return {
        // The keys stretch the event itself, with Shift.
        "aria-hidden": true,
        onPointerDown: (down) =>
          press(down, () => ({
            ...{ reason: "resize", title: own.title, from: own },
            changeAt: (spot) => resizeEvent(own, edge, spot, rules),
          })),
      };
    },
    getSlotProps: (slot) =>
      ({
        [SLOT]: JSON.stringify(slot),
        ...(onCreate && {
          onPointerDown: (down) => {
            const target = down.target as Element;
            // An event that can't be moved, or a button in the slot.
            const other = target.closest("a,button,input,select,textarea,[data-event-id]");
            if (other && other !== down.currentTarget) return;
            press(
              down,
              (from) =>
                from && {
                  ...{ reason: "create", title: labels.newEvent },
                  changeAt: (spot) => drawEvent(from, spot, rules),
                },
            );
          },
        }),
      }) as ReturnType<UseEventDragReturn<Data>["getSlotProps"]>,
    getSourceProps: (item) => {
      const isOwn = preview?.reason === "place" && preview.event.id === item.id;
      const state = { "data-dragging": isOwn ? ("" as const) : undefined };
      if (!onPlace || waiting.some(({ event }) => event.id === item.id)) return state;
      const subject: Subject<Data> = {
        ...{ reason: "place", title: item.title, item },
        changeAt: (spot) => placeItem(item, spot, rules),
      };
      return {
        ...state,
        "aria-describedby": describedBy,
        onPointerDown: (down) => press(down, () => subject, down.currentTarget),
        onKeyDown: (key) => {
          if (!isPickUp(key)) return;
          const today = toWallTime(Date.now(), timeZone).slice(0, 10);
          const spot = firstSpot(slotsNow(), item, today, snap);
          pickUp(subject, spot, spot && placeItem(item, spot, rules), key.currentTarget);
        },
        onKeyUp,
        style: still,
      };
    },
    startCreate: (slot, minute = slot.startMinute) => {
      const spot: EventSpot = { slot, minute: minute ?? null };
      const active = activeNow() as HTMLElement | null;
      const subject = {
        ...({ reason: "create", title: labels.newEvent } as const),
        changeAt: (to: EventSpot) => drawEvent(spot, to, rules),
      };
      if (onCreate) pickUp(subject, spot, drawEvent(spot, spot, rules), active ?? undefined);
    },
    region: createElement(
      Fragment,
      null,
      region,
      createElement("span", { id: describedBy, hidden: true }, labels.hint),
    ),
  };
}
