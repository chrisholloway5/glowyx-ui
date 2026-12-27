import { cn } from "cn";
import {
  Badge,
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  type EventCalendarSource,
  EventCalendarWeek,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { AppWindow } from "./parts.tsx";

const calendars: EventCalendarSource[] = [
  { id: "hall", label: "Hall" },
  { id: "shifts", label: "Shifts", tone: "chart-2" },
  { id: "people", label: "People", tone: "chart-3" },
];

const entry = (calendarId: string, title: string, day: number, start: string, end: string) =>
  ({
    id: title + day,
    calendarId,
    title,
    start: `2026-10-${day}T${start}`,
    end: `2026-10-${day}T${end}`,
  }) satisfies CalendarEvent;

/** It counts back from Friday at six: what has to happen first lies before it. */
const events: CalendarEvent[] = [
  entry("people", "All together", 12, "10:00", "11:00"),
  entry("shifts", "Linh", 12, "13:00", "17:00"),
  entry("hall", "Chairs come", 13, "11:00", "12:30"),
  entry("shifts", "Kwabena", 13, "14:00", "18:00"),
  entry("shifts", "Tendai", 14, "10:00", "14:00"),
  entry("hall", "Ladder and lights", 14, "15:00", "17:00"),
  entry("shifts", "Bo", 14, "17:30", "20:00"),
  entry("people", "Walk through", 15, "11:00", "12:00"),
  entry("hall", "Sound and stage", 15, "13:00", "16:00"),
  entry("people", "Set the tables", 15, "16:30", "19:00"),
  entry("shifts", "Hemi", 16, "11:00", "14:00"),
  entry("hall", "Last look", 16, "15:00", "16:00"),
  { ...entry("hall", "Open house", 16, "18:00", "20:00"), tone: "brand" },
];

export function Calendar({ narrow }: { narrow: boolean }) {
  return (
    <AppWindow
      page="Calendar"
      title={narrow ? "Your week" : "October 12 to 16"}
      about={narrow ? "Doors open on Friday at six" : "Open house, Friday at six"}
      aside={
        narrow ? (
          <Badge variant="secondary">4 days to go</Badge>
        ) : (
          <SegmentedControl defaultValue="week" size="sm" aria-label="View">
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
            <SegmentedControlItem value="month">Month</SegmentedControlItem>
          </SegmentedControl>
        )
      }
      narrow={narrow}
      // All days are in sight, where the calendar itself would let people push them aside.
      className={cn(
        "[&_[data-slot=time-grid-scroll]]:[--glowyx-time-grid-in-sight:var(--glowyx-time-grid-columns)]",
        narrow ? "-mx-4 [&_[data-slot=time-grid-all-day]]:hidden" : "-mx-5",
      )}
    >
      <EventCalendar
        events={narrow ? events.filter(({ start }) => start.slice(11) >= "15:00") : events}
        calendars={calendars}
        defaultDate={narrow ? "2026-10-14" : "2026-10-12"}
        views={["week"]}
        locale="en-US"
        timeZone="UTC"
        size={narrow ? "sm" : "md"}
        className="w-full rounded-none border-x-0"
      >
        <EventCalendarContent>
          <EventCalendarWeek
            days={narrow ? 3 : "work"}
            startHour={narrow ? 15 : 10}
            endHour={21}
            hourHeight={narrow ? 30 : 38}
          />
        </EventCalendarContent>
      </EventCalendar>
    </AppWindow>
  );
}
