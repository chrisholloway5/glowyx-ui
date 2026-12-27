"use client";

import {
  addDays,
  type CalendarEvent,
  EventCalendar,
  EventCalendarAgenda,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  useToday,
} from "glowyx-ui";

type Plan = [
  title: string,
  day: number,
  from: string,
  to: string,
  calendarId: string,
  place?: string,
];
const plans: Plan[] = [
  ["Stand-up", 0, "09:00", "09:15", "team"],
  ["Lunch with the new neighbours", 0, "12:30", "13:30", "own", "Corner café, Mill Lane"],
  ["Night train to Vienna", 0, "22:45", "07:10", "own", "Platform 9, coach 23"],
  ["Call with the printer", 1, "10:00", "10:30", "team"],
  ["Dentist", 4, "08:15", "09:00", "own", "Harbour Street 12"],
  ["Review of the spring catalogue", 8, "14:00", "16:00", "team", "Blue room"],
];

/** The events of these plans, counted from a day. */
function eventsFrom(today: string): CalendarEvent<string>[] {
  const all = plans.map(([title, day, from, to, calendarId, place]) => ({
    ...{ id: title, title, calendarId, data: place },
    start: `${addDays(today, day)}T${from}`,
    end: `${addDays(today, to < from ? day + 1 : day)}T${to}`,
  }));
  const fair = { id: "fair", title: "Book fair", calendarId: "team", data: "Hall 3" };
  return [...all, { ...fair, start: addDays(today, 3), end: addDays(today, 5) }];
}

export default function EventCalendarAgendaBasic() {
  // These events are always near. Yours have days of their own.
  const today = useToday();
  return (
    <EventCalendar
      events={today ? eventsFrom(today) : []}
      loading={!today}
      calendars={[
        { id: "team", label: "Team" },
        { id: "own", label: "Own", tone: "success" },
      ]}
      views={["agenda"]}
      className="w-full max-w-2xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarAgenda<string> renderDetails={({ data }) => data} />
      </EventCalendarContent>
    </EventCalendar>
  );
}
