"use client";

import { cn } from "cn";
import { type ReactNode, useRef, useState } from "react";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { type CalendarEvent, eventSpan } from "../../lib/event-layout.js";
import { EventCalendarEvent, useEventCalendar } from "./event-calendar.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

export interface EventCalendarMoreProps {
  date: PlainDate;
  /** "3 more". */
  text: string;
  /** Its whole name, which begins with the text: "3 more on Thursday 24 December". */
  label: string;
  /** What the popover lists. */
  events: readonly CalendarEvent[];
  /** Stands in the popover in place of the list. */
  children?: ReactNode | undefined;
}

/** The events of a day that there is no room for, behind a count. Week and month share it. */
export function EventCalendarMore({ date, text, label, events, children }: EventCalendarMoreProps) {
  const { onEventPress, settings, size, view } = useEventCalendar();
  const { locale, timeZone } = settings;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const parts = { weekday: "long", day: "numeric", month: "long" } as const;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={trigger}
        data-slot="event-calendar-more"
        className={cn(
          "relative flex h-6 w-full min-w-0 select-none items-center rounded-md px-2 text-start font-medium text-muted-foreground",
          "cursor-(--glowyx-cursor-action,pointer) hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
          "focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          size === "sm" ? "text-[0.6875rem] leading-4" : "text-xs leading-4",
        )}
      >
        <span data-slot="event-calendar-more-name" className="sr-only">
          {label}
        </span>
        <span aria-hidden="true" data-slot="event-calendar-more-text" className="truncate">
          {text}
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
