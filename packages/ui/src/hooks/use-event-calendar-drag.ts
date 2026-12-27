"use client";

import {
  createElement,
  Fragment,
  type HTMLAttributes,
  type RefObject,
  useRef,
  useState,
} from "react";
import type { UseEventCalendarReturn } from "../components/ui/event-calendar.js";
import { drawEvent, type EventSlot } from "../lib/event-drag-math.js";
import type { CalendarEvent, WeekEventBar } from "../lib/event-layout.js";
import { useAnnounce } from "./use-announce.js";
import { guestOf, useEventCalendarExit } from "./use-event-calendar-outlet.js";
import { type UseEventDragReturn, useEventDrag } from "./use-event-drag.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseEventCalendarDragReturn<Data> extends UseEventDragReturn<Data> {
  /** The events with the one that is on its way still in its old place, so that the others hold still. */
  resting: readonly CalendarEvent<Data>[];
  /**
   * The one that is on its way, in its new place. A list beside the calendar may have brought it. `null`
   * too while it is held over such a list.
   */
  lifted: CalendarEvent<Data> | null;
  /** Whether that one can't be put down where it is. */
  refused: boolean;
  /** Whether it is the one that is on its way, so that only an outline is left in this place. */
  hasLeft: (event: CalendarEvent) => boolean;
  /** Whether it is new and being saved, or on its way out into a list. */
  isSaving: (event: CalendarEvent) => boolean;
  /** Makes a new event of a slot that was pressed, unless the press has done something else. */
  press: (slot: EventSlot, cause: Event) => void;
  /** For the element round the slots, which hears of presses and keys before they do. */
  rootProps: Pick<
    HTMLAttributes<HTMLElement>,
    "onPointerDownCapture" | "onKeyDownCapture" | "onKeyDown"
  >;
}

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null)?.then === "function";

/** What the views of Event Calendar with days or hours share: useEventDrag, and what goes with it. */
export function useEventCalendarDrag<Data>(
  calendar: UseEventCalendarReturn<Data>,
  root: RefObject<HTMLElement | null>,
  snapMinutes = 15,
): UseEventCalendarDragReturn<Data> {
  const { dragOptions } = calendar;
  /** A list beside the calendar has the event now, and says so itself. */
  const isTaken = useRef(false);
  const canceled = (title: string) =>
    isTaken.current ? "" : (dragOptions.labels?.canceled?.(title) ?? `${title}, put back`);
  const drag = useEventDrag({
    ...dragOptions,
    ...{ gridRef: root, snapMinutes, labels: { ...dragOptions.labels, canceled } },
  });
  const { events, preview } = drag;
  const exit = useEventCalendarExit(calendar, { root, preview, isTaken });
  const { announce, region } = useAnnounce({ delay: 100 });
  /** Made with a press, while their promise is open. */
  const [made, setMade] = useState<readonly CalendarEvent<Data>[]>([]);
  const count = useRef(0);

  // Two presses come up on a slot and mean none: one that has drawn an event, and one that closes the
  // list behind a count.
  const pointer = useRef<"none" | "down" | "done">("none");
  /** The event that had the focus while it was on its way. */
  const held = useRef<string | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (preview && pointer.current === "down") pointer.current = "done";
    const page = root.current?.getRootNode() as Document | undefined;
    const now = page?.activeElement as HTMLElement | null | undefined;
    if (preview) {
      held.current = now?.dataset.eventId === preview.event.id ? preview.event.id : null;
      return;
    }
    // The grid gives a focus that is lost to the slot it was in. After Escape it belongs to the event,
    // which is back in its old place. Somebody else may have it, such as a dialog that opened.
    const wanted = held.current;
    held.current = null;
    const isFree = !now || now === page?.body || root.current?.contains(now);
    if (!wanted || !isFree || now?.dataset.eventId === wanted) return;
    const all = root.current?.querySelectorAll<HTMLElement>("[data-event-id]") ?? [];
    [...all].find(({ dataset }) => dataset.eventId === wanted)?.focus({ preventScroll: true });
  });

  const press = (slot: EventSlot, cause: Event) => {
    const { onCreate, canDrop, timeZone = "UTC", labels: words } = dragOptions;
    if (!onCreate || pointer.current === "done") return;
    const spot = (minute: number | undefined) => ({ slot, minute: minute ?? null });
    const rules = { snap: snapMinutes, zone: timeZone };
    const change = drawEvent(spot(slot.startMinute), spot(slot.endMinute), rules);
    if (!change) return;
    const title = words?.newEvent ?? "New event";
    const event: CalendarEvent<Data> = { id: `pressed/${count.current++}`, title, ...change };
    const name = calendar.nameOf(event);
    const { events } = calendar;
    const answer = canDrop?.(event, { reason: "create", slot, from: undefined, events }) ?? true;
    if (answer !== true) {
      const why = typeof answer === "string" ? answer : undefined;
      announce(words?.refused?.(name, why) ?? `${why ?? "Not possible"}: ${name}`);
      return;
    }
    announce(name);
    let isOver = false;
    const settle = () => {
      isOver = true;
      setMade((all) => all.filter((other) => other !== event));
    };
    const revert = () => {
      if (isOver) return;
      settle();
      announce(words?.failed?.(title) ?? `${title} couldn't be saved and was put back`);
    };
    const result = onCreate(change, { reason: "create", event: cause, revert });
    if (!isPromise(result) || isOver) return;
    setMade((all) => [...all, event]);
    // The error goes on to whoever listens for those that nobody has caught.
    result.then(settle, (error: unknown) => {
      revert();
      throw error;
    });
  };

  // ---- What a list beside the calendar brings.

  const guest = events.find((event) => guestOf(event));
  const state = guest && guestOf(guest);
  /** It is on its way. Else it was put down, and is being saved. */
  const brought = state?.pending ? undefined : guest;
  const others = ((state?.others ?? []) as readonly CalendarEvent<Data>[]).filter(
    (other) => !events.some(({ id }) => id === other.id),
  );
  const saving = [...made, ...others, ...(guest && guest !== brought ? [guest] : [])];
  const isSaving = (event: CalendarEvent) =>
    saving.some(({ id }) => id === event.id) || exit.isLeaving(event);

  const inPlace = events.flatMap((event) => {
    if (event === brought) return [];
    if (event.id !== preview?.event.id) return [event];
    return preview.from ? [preview.from] : [];
  });
  return {
    ...drag,
    events: [...events, ...made, ...others],
    resting: [...inPlace, ...made, ...others],
    lifted: exit.isOut ? null : (preview?.event ?? brought ?? null),
    refused: preview ? !preview.allowed : state?.refused === true,
    hasLeft: ({ id }) => id === preview?.from?.id,
    isSaving,
    getEventProps: (event) => {
      const isBrought = event.id === brought?.id;
      if (isBrought || isSaving(event)) {
        // It isn't an event of the app yet, or not for long, so nobody can move it from here.
        return {
          "data-event-id": event.id,
          "data-dragging": isBrought ? "" : undefined,
          "data-refused": isBrought && state?.refused ? "" : undefined,
          "data-pending": isBrought ? undefined : "",
        };
      }
      const props = drag.getEventProps(event);
      const hint = props.onKeyDown && exit.hintFor(event);
      return hint
        ? { ...props, "aria-describedby": `${props["aria-describedby"]} ${hint}` }
        : props;
    },
    getHandleProps: (event, edge) =>
      isSaving(event) ? { "aria-hidden": true, hidden: true } : drag.getHandleProps(event, edge),
    press,
    rootProps: {
      onPointerDownCapture: (down) => {
        const isOpen = root.current?.querySelector("[data-popup-open]");
        pointer.current = isOpen ? "done" : "down";
        exit.follow(down.nativeEvent);
      },
      onKeyDownCapture: () => {
        pointer.current = "none";
      },
      onKeyDown: exit.onKeyDown,
    },
    region: createElement(Fragment, null, drag.region, region, exit.note),
  };
}

/**
 * The lane for an event that is on its way over others: the first that is free on its days, or the last
 * one, where it lies on top. So no row grows and shrinks under the pointer.
 */
export function laneOver(
  lanes: readonly (readonly Pick<WeekEventBar, "column" | "span">[])[],
  { column, span }: Pick<WeekEventBar, "column" | "span">,
): number {
  const free = lanes.findIndex((lane) =>
    lane.every((bar) => bar.column >= column + span || bar.column + bar.span <= column),
  );
  return free < 0 ? Math.max(0, lanes.length - 1) : free;
}
