"use client";

import {
  addDays,
  Button,
  type CalendarEvent,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EventCalendarAgenda,
  useToday,
} from "glowyx-ui";

export default function EventCalendarAgendaPanel() {
  // These events are always near. Yours have days of their own.
  const today = useToday() ?? "2026-12-24";
  const on = (day: number, time: string) => `${addDays(today, day)}T${time}`;
  const events: CalendarEvent[] = [
    { id: "ship", title: "Ship the parcels", start: on(1, "08:30"), end: on(1, "10:00") },
    { id: "swap", title: "Swap shifts with Noor", start: on(1, "14:00"), end: on(1, "22:00") },
    { id: "stock", title: "Count the stock", start: addDays(today, 3), end: addDays(today, 4) },
    { id: "tax", title: "Papers to the accountant", start: on(6, "11:00"), end: on(6, "11:30") },
    { id: "cook", title: "Cooking course", start: on(9, "18:00"), end: on(9, "21:00") },
    { id: "later", title: "Fire drill", start: on(12, "10:00"), end: on(12, "10:15") },
  ];
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Next up</CardTitle>
      </CardHeader>
      <CardContent>
        <EventCalendarAgenda
          events={events}
          limit={4}
          density="compact"
          size="sm"
          onEventPress={() => {}}
          emptyAction={<Button variant="outline">Plan something</Button>}
        />
      </CardContent>
    </Card>
  );
}
