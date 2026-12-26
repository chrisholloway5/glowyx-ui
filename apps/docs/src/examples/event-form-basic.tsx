"use client";

import { EventForm, type EventFormEvent } from "glowyx-ui";
import { useState } from "react";

const calendars = [
  { id: "work", label: "Work", tone: "info" as const },
  { id: "home", label: "Home", tone: "success" as const },
];

export default function EventFormBasic() {
  const [event, setEvent] = useState<EventFormEvent>({
    id: "choir/2027-01-14",
    title: "Choir practice",
    start: "2027-01-14T19:00",
    end: "2027-01-14T20:30",
    seriesStart: "2026-12-24T19:00",
    rule: "FREQ=WEEKLY;BYDAY=TH",
    calendarId: "home",
    place: "Old Town Hall",
    reminders: [30],
  });
  return (
    <div className="w-full max-w-sm rounded-xl border border-border p-5">
      <EventForm
        locale="en-GB"
        event={event}
        calendars={calendars}
        onDelete={() => {}}
        onSubmit={async (next) => {
          await new Promise((done) => setTimeout(done, 800));
          setEvent({ ...next, seriesStart: event.seriesStart });
        }}
      />
    </div>
  );
}
