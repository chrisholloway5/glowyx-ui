"use client";

import { addDays, Badge, type CalendarEvent, EventCalendarAgenda, useToday } from "glowyx-ui";

interface Evening {
  place: string;
  left: number;
}

const evenings: [
  title: string,
  day: number,
  from: string,
  to: string,
  place: string,
  left: number,
][] = [
  ["Poems by candlelight", 2, "19:30", "21:00", "Town library", 0],
  ["A crime writer answers", 5, "20:00", "22:00", "Old brewery", 14],
  ["Stories for small ears", 6, "15:00", "16:00", "Town library", 3],
  ["The long night of short books", 20, "20:00", "01:00", "Old brewery", 48],
];

export default function EventCalendarAgendaAlone() {
  // These evenings are always near. Yours have days of their own.
  const today = useToday();
  const on = (day: number, time: string) => `${addDays(today ?? "2026-12-24", day)}T${time}`;
  const events = evenings.map(
    ([title, day, from, to, place, left]): CalendarEvent<Evening> => ({
      ...{ id: title, title, data: { place, left } },
      ...{ start: on(day, from), end: on(to < from ? day + 1 : day, to) },
    }),
  );
  return (
    <section className="w-full max-w-2xl">
      <h2 className="mb-2 px-2 font-semibold text-2xl">Readings</h2>
      <EventCalendarAgenda<Evening>
        events={today ? events : []}
        loading={!today}
        locale="en-GB"
        hrefFor={({ id }) => `#${encodeURIComponent(id)}`}
        renderDetails={({ data }) => data?.place}
        renderEnd={({ data }) =>
          data && data.left < 5 ? (
            <Badge variant={data.left ? "warning" : "secondary"}>
              {data.left ? `${data.left} seats left` : "Sold out"}
            </Badge>
          ) : null
        }
      />
    </section>
  );
}
