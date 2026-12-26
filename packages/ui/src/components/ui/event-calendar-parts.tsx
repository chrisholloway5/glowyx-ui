"use client";

import { cn } from "cn";
import { type ReactNode, useRef, useState } from "react";
import type { UseEventCalendarDragReturn } from "../../hooks/use-event-calendar-drag.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { type CalendarEvent, eventSpan } from "../../lib/event-layout.js";
import {
  EventCalendarEvent,
  type EventCalendarEventProps,
  useEventCalendar,
} from "./event-calendar.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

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

export interface EventCalendarPieceProps extends EventCalendarEventProps {
  drag: UseEventCalendarDragReturn<unknown>;
  /** The ends that can be taken hold of. */
  edges?: readonly Edge[] | undefined;
  /** What it is as long as. Default `"hours"`. */
  along?: keyof typeof handles | undefined;
}

/** An event with all that a pointer and the keys do to it. The element around it is `group/event`. */
export function EventCalendarPiece({
  drag,
  event,
  edges,
  along = "hours",
  children,
  ...props
}: EventCalendarPieceProps) {
  const { events } = useEventCalendar();
  // One that is only being drawn or saved is no event of the app yet, so nobody can open it.
  const isNew = drag.isSaving(event) || !events.some(({ id }) => id === event.id);
  return (
    <EventCalendarEvent
      event={event}
      {...props}
      {...drag.getEventProps(event)}
      {...(isNew && { onClick: (press) => press.preventDefault() })}
    >
      {children}
      {edges?.map((edge) => (
        <span
          key={edge}
          data-slot="event-calendar-handle"
          data-edge={edge}
          {...drag.getHandleProps(event, edge)}
          className={cn(
            "absolute after:absolute after:inset-x-0 after:mx-auto after:h-0.5 after:w-5 after:rounded-full after:bg-current after:opacity-0 group-hover/event:after:opacity-50 forced-colors:after:bg-[CanvasText]",
            handles[along][edge],
          )}
        />
      ))}
    </EventCalendarEvent>
  );
}

/** What is left in the old place of an event that is on its way. */
export function EventCalendarOrigin() {
  return (
    <div
      aria-hidden="true"
      data-slot="event-calendar-origin"
      className="h-full rounded-md border border-muted-foreground/60 border-dashed"
    />
  );
}

export interface EventCalendarMoreProps {
  date: PlainDate;
  /** "3 more". */
  text: string;
  /** Its whole name, which begins with the text: "3 more on Thursday 24 December". */
  label: string;
  /** What the popover lists. */
  events: readonly CalendarEvent[];
  /** For a grid whose own keys lead to it. */
  tabIndex?: number | undefined;
  /** Stands in the popover in place of the list. */
  children?: ReactNode | undefined;
}

/** The events of a day that there is no room for, behind a count. */
export function EventCalendarMore({
  date,
  text,
  label,
  events,
  tabIndex,
  children,
}: EventCalendarMoreProps) {
  const { onEventPress, settings, size, view } = useEventCalendar();
  const { locale, timeZone } = settings;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const parts = { weekday: "long", day: "numeric", month: "long" } as const;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={trigger}
        tabIndex={tabIndex}
        data-slot="event-calendar-more"
        className={cn(
          "relative flex h-6 w-full min-w-0 select-none items-center rounded-md px-2 text-start font-medium text-muted-foreground",
          "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
          "focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          size === "sm" ? "text-[0.6875rem] leading-4" : "text-xs leading-4",
        )}
      >
        <span data-slot="event-calendar-more-name" className="sr-only" suppressHydrationWarning>
          {label}
        </span>
        <span aria-hidden="true" data-slot="event-calendar-more-text" className="truncate">
          <bdi>{text}</bdi>
        </span>
      </PopoverTrigger>
      <PopoverContent size="sm" align="start">
        <PopoverTitle>{formatDate(date, { locale, parts })}</PopoverTitle>
        {children ?? (
          <ul data-slot="event-calendar-more-events" className="m-0 grid list-none gap-1 p-0">
            {events.map((event) => (
              <li key={event.id} data-slot="event-calendar-more-event" className="min-w-0">
                <EventCalendarEvent
                  // It is only to read here: a drag would begin on the days below the popover.
                  event={onEventPress ? event : { ...event, readOnly: true }}
                  layout={eventSpan(event, timeZone).long ? "line" : "dot"}
                  {...(onEventPress && {
                    onClick: (press) => {
                      press.preventDefault();
                      // This list goes, and what the app opens needs something to stand beside.
                      const element = trigger.current ?? press.currentTarget;
                      setOpen(false);
                      onEventPress(event, { element, event: press.nativeEvent, view });
                    },
                  })}
                />
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
