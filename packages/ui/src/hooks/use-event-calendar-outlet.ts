"use client";

import {
  createElement,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { UseEventCalendarReturn } from "../components/ui/event-calendar.js";
import type { CalendarEvent } from "../lib/event-layout.js";
import type { EventDragPreview } from "./use-event-drag.js";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * What the views of an EventCalendar and a list beside them tell each other. The list brings events in,
 * and takes them out again. A view of somebody's own knows nothing of it: it shows what comes in as an
 * event like the others.
 */

/** How an event stands that a list brings. */
export interface EventCalendarGuest {
  /** It can't be put down where it is. */
  refused: boolean;
  /** It was put down, and its promise is still open. */
  pending: boolean;
  /** Others that were put down before and aren't saved yet: a calendar has room for one guest. */
  others: readonly CalendarEvent[];
}

const guests = new WeakMap<CalendarEvent, EventCalendarGuest>();

/** The event to hand to `setGuest` of the calendar. */
export function asGuest<Data>(
  event: CalendarEvent<Data>,
  guest: EventCalendarGuest,
): CalendarEvent<Data> {
  const own = { ...event };
  guests.set(own, guest);
  return own;
}

/** What is known of an event, if a list has brought it. */
export const guestOf = (event: CalendarEvent): EventCalendarGuest | undefined => guests.get(event);

/** A list that takes events out of the calendar. */
export interface EventCalendarOutlet {
  /** Where an event is let go. */
  ref: RefObject<HTMLElement | null>;
  /** Tells a screen reader of the key that takes an event out. */
  hint: string;
  accepts: (event: CalendarEvent) => boolean;
  /** The ids of those that it has taken, while their promise is open. */
  leaving: readonly string[];
  /** An event is held over it, at a point of the window. `null` when it is there no longer. */
  onOver: (event: CalendarEvent | null, x: number, y: number) => void;
  /** An event was let go there, or sent there with a key. */
  onTake: (event: CalendarEvent, cause: Event) => void;
}

type Content = RefObject<HTMLElement | null>;
interface Store {
  outlets: readonly EventCalendarOutlet[];
  listeners: Set<() => void>;
}
/** By the ref that all parts of a calendar share. */
const stores = new WeakMap<Content, Store>();
const none: readonly EventCalendarOutlet[] = [];

function storeOf(content: Content): Store {
  const kept = stores.get(content);
  if (kept) return kept;
  const store: Store = { outlets: none, listeners: new Set() };
  stores.set(content, store);
  return store;
}

/** For a list, which takes events out as long as it hands an outlet. Keep that the same between renders. */
export function useEventCalendarOutlet(content: Content, outlet: EventCalendarOutlet | null): void {
  useEffect(() => {
    if (!outlet) return;
    const store = storeOf(content);
    const set = (outlets: Store["outlets"]) => {
      store.outlets = outlets;
      for (const listener of store.listeners) listener();
    };
    set([...store.outlets, outlet]);
    return () => set(store.outlets.filter((other) => other !== outlet));
  }, [content, outlet]);
}

export interface UseEventCalendarExitOptions<Data> {
  /** The element with the slots in it. */
  root: RefObject<HTMLElement | null>;
  /** What useEventDrag has on its way. */
  preview: EventDragPreview<Data> | null;
  /** Is `true` while useEventDrag is told that an event is gone, so that it doesn't say it was put back. */
  isTaken: MutableRefObject<boolean>;
}

export interface UseEventCalendarExitReturn {
  /** An event is held over a list, so it is nowhere in the grid. */
  isOut: boolean;
  /** Goes with a press in the grid. Call it before useEventDrag hears of the press. */
  follow: (down: PointerEvent) => void;
  /** A list has taken it, and that is being saved. */
  isLeaving: (event: CalendarEvent) => boolean;
  /** For the element round the events. */
  onKeyDown: (key: KeyboardEvent<HTMLElement>) => void;
  /** The id of the note that belongs to an event which can be taken out. */
  hintFor: (event: CalendarEvent) => string | undefined;
  /** The text with that id. Can't be seen. */
  note: ReactNode;
}

/** For a view: the way out of the calendar, into a list beside it. */
export function useEventCalendarExit<Data>(
  calendar: UseEventCalendarReturn<Data>,
  { root, preview, isTaken }: UseEventCalendarExitOptions<Data>,
): UseEventCalendarExitReturn {
  const { contentRef } = calendar;
  const id = useId();
  const [isOut, setIsOut] = useState(false);
  const subscribe = useCallback(
    (listener: () => void) => {
      const { listeners } = storeOf(contentRef);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    [contentRef],
  );
  const outlets = useSyncExternalStore(
    subscribe,
    () => storeOf(contentRef).outlets,
    () => none,
  );
  const isLeaving = ({ id: own }: CalendarEvent) =>
    outlets.some(({ leaving }) => leaving.includes(own));
  const outletsFor = (event: CalendarEvent<Data> | undefined) =>
    event && !isLeaving(event) && calendar.canEdit(event)
      ? outlets.filter(({ accepts }) => accepts(event))
      : [];

  /** The event in the hand and the list that it is held over. */
  const heldAt = useStableCallback(({ clientX: x, clientY: y }: PointerEvent) => {
    const event = preview?.reason === "move" ? preview.from : undefined;
    const outlet = outletsFor(event).find(({ ref }) => {
      const box = ref.current?.getBoundingClientRect();
      return box && x >= box.left && x < box.right && y >= box.top && y < box.bottom;
    });
    return event && outlet && { event, outlet };
  });

  /** Ends what goes with a press. */
  const stopNow = useRef<(() => void) | undefined>(undefined);
  const follow = (down: PointerEvent) => {
    stopNow.current?.();
    const view = root.current?.ownerDocument.defaultView;
    if (!view || outlets.length === 0 || down.button !== 0 || !down.isPrimary) return;
    const { pointerId, pointerType, clientX, clientY } = down;
    let over: EventCalendarOutlet | undefined;
    const goOver = (next: EventCalendarOutlet | undefined) => {
      if (over === next) return;
      over?.onOver(null, 0, 0);
      over = next;
      setIsOut(next !== undefined);
    };

    // useEventDrag keeps an event in the grid. So the pointer isn't there for it while it is over a list.
    let isTold = false;
    const tell = (type: string, buttons: number) => {
      const point = { pointerId, pointerType, clientX, clientY, buttons };
      isTold = true;
      view.dispatchEvent(new PointerEvent(type, point));
      isTold = false;
    };
    const move = (event: PointerEvent) => {
      if (isTold || event.pointerId !== pointerId) return;
      const isDown = pointerType !== "mouse" || (event.buttons & 1) === 1;
      const held = isDown ? heldAt(event) : undefined;
      if (held) {
        event.stopImmediatePropagation();
        // It is back where it began: at the edge of the grid, the grid would go on scrolling.
        if (!over) tell("pointermove", event.buttons);
      }
      goOver(held?.outlet);
      held?.outlet.onOver(held.event, event.clientX, event.clientY);
    };
    const end = (event: PointerEvent) => {
      if (isTold || event.pointerId !== pointerId) return;
      const held = event.type === "pointerup" ? heldAt(event) : undefined;
      stop();
      if (!held) return;
      event.stopImmediatePropagation();
      isTaken.current = true;
      tell("pointercancel", 0);
      isTaken.current = false;
      held.outlet.onTake(held.event, event);
    };
    const stop = () => {
      stopNow.current = undefined;
      goOver(undefined);
      view.removeEventListener("pointermove", move, true);
      view.removeEventListener("pointerup", end, true);
      view.removeEventListener("pointercancel", end, true);
    };
    stopNow.current = stop;
    view.addEventListener("pointermove", move, true);
    view.addEventListener("pointerup", end, true);
    view.addEventListener("pointercancel", end, true);
  };

  // Escape puts the event back while the button is still down.
  const isHeld = preview !== null;
  useEffect(() => {
    if (isHeld) return () => stopNow.current?.();
  }, [isHeld]);

  return {
    isOut,
    follow,
    isLeaving,
    onKeyDown: (key) => {
      if (preview || key.defaultPrevented || !/^(?:Delete|Backspace)$/.test(key.key)) return;
      if (key.ctrlKey || key.metaKey || key.altKey || key.shiftKey) return;
      const { eventId } = (key.target as HTMLElement).dataset;
      const event = calendar.events.find((own) => own.id === eventId);
      const [outlet] = outletsFor(event);
      if (!event || !outlet) return;
      key.preventDefault();
      outlet.onTake(event, key.nativeEvent);
    },
    hintFor: (event) => (outletsFor(event as CalendarEvent<Data>).length > 0 ? id : undefined),
    note: outlets[0] && createElement("span", { id, hidden: true }, outlets[0].hint),
  };
}
