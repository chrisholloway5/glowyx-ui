"use client";

import { TimeSlots } from "glowyx-ui";
import { useState } from "react";

const free = [
  { start: "2026-12-29T10:00:00Z", end: "2026-12-29T10:30:00Z" },
  { start: "2026-12-29T11:30:00Z", end: "2026-12-29T12:00:00Z" },
  { start: "2026-12-29T15:00:00Z", end: "2026-12-29T15:30:00Z" },
];

export default function TimeSlotsConfirm() {
  const [booked, setBooked] = useState(false);
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <p className="font-medium text-sm">Call with Ines, Tuesday 29 December</p>
      <TimeSlots
        date="2026-12-29"
        slots={free}
        timeZone="Europe/London"
        locale="en-GB"
        onValueChange={() => setBooked(false)}
        // Return your request's promise: the button turns until it is done.
        onConfirm={async () => {
          await new Promise((done) => setTimeout(done, 1200));
          setBooked(true);
        }}
      />
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {booked && "It is in your calendar."}
      </p>
    </div>
  );
}
