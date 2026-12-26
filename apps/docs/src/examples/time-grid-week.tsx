"use client";

import {
  addDays,
  type CalendarEvent,
  formatTimeOfDay,
  layoutDayEvents,
  layoutWeekEvents,
  startOfWeek,
  TimeGrid,
  TimeGridAllDay,
  TimeGridColumn,
  TimeGridHeader,
  TimeGridNow,
  useToday,
} from "glowyx-ui";

const zone = "Europe/London";
const nine = [{ start: "09:00", end: "17:30" }];
const office = { 1: nine, 2: nine, 3: nine, 4: nine, 5: nine };

function eventsOf(monday: string): CalendarEvent[] {
  const at = (day: number, time: string) => `${addDays(monday, day)}T${time}`;
  return [
    { id: "fair", title: "Book fair", start: addDays(monday, 1), end: addDays(monday, 3) },
    { id: "gym", title: "Swimming", start: at(1, "06:30"), end: at(1, "07:15") },
    { id: "plan", title: "Plan the week", start: at(0, "09:00"), end: at(0, "10:00") },
    { id: "review", title: "Cover review", start: at(2, "10:00"), end: at(2, "12:00") },
    { id: "call", title: "Call the printer", start: at(2, "11:00"), end: at(2, "11:30") },
    { id: "lunch", title: "Lunch with Mira", start: at(3, "12:30"), end: at(3, "13:30") },
    { id: "proofs", title: "Proofs are due", start: at(4, "15:00"), end: at(4, "16:30") },
  ];
}

export default function TimeGridWeek() {
  // A server doesn't know the reader's day, so it draws a fixed one.
  const today = useToday({ timeZone: zone }) ?? "2026-12-24";
  const monday = startOfWeek(today, 1);
  const days = Array.from({ length: 7 }, (_, day) => addDays(monday, day));
  const events = eventsOf(monday);
  const { lanes } = layoutWeekEvents(events, days, zone, { longOnly: true });
  return (
    <TimeGrid
      aria-label="This week"
      className="h-120"
      columns={days.map((date) => ({ id: date, date }))}
      startHour={8}
      endHour={20}
      businessHours={office}
      timeZone={zone}
    >
      <TimeGridHeader>
        <TimeGridAllDay lanes={lanes}>
          {({ event }) => (
            <button
              type="button"
              className="overflow-clip rounded-md border border-transparent bg-primary px-2 text-start font-medium text-primary-foreground text-xs focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
            >
              {/* Stays in sight as long as a part of its bar does. */}
              <span className="sticky start-[calc(var(--glowyx-time-grid-gutter,3.5rem)+0.5rem)] block w-fit max-w-full truncate">
                {event.title}
              </span>
            </button>
          )}
        </TimeGridAllDay>
      </TimeGridHeader>
      {days.map((date) => (
        <TimeGridColumn key={date} columnId={date} items={layoutDayEvents(events, date, zone)}>
          {({ event, height }, { outside }) => (
            <button
              type="button"
              className="flex min-h-6 flex-col items-start overflow-hidden rounded-md border border-transparent border-s-2 border-s-primary bg-secondary px-1.5 py-0.5 text-start text-secondary-foreground text-xs focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {outside ? (
                <span className="max-w-full truncate" suppressHydrationWarning>
                  {formatTimeOfDay(event.start, { hourCycle: 24, locale: "en-GB" })} {event.title}
                </span>
              ) : (
                <span className={`max-w-full font-medium ${height < 45 ? "truncate" : ""}`}>
                  {event.title}
                </span>
              )}
            </button>
          )}
        </TimeGridColumn>
      ))}
      <TimeGridNow />
    </TimeGrid>
  );
}
