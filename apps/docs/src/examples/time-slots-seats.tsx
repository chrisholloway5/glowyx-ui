"use client";

import { TimeSlots } from "glowyx-ui";

const classes = [
  { start: "2026-12-30T07:00:00Z", seats: 4 },
  { start: "2026-12-30T09:00:00Z", seats: 0 },
  { start: "2026-12-30T12:15:00Z", seats: 11 },
  { start: "2026-12-30T17:30:00Z", seats: 0 },
  { start: "2026-12-30T18:45:00Z", seats: 2 },
];

export default function TimeSlotsSeats() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="font-medium text-sm">Beginners' yoga, Wednesday 30 December</p>
      <TimeSlots
        date="2026-12-30"
        slots={classes}
        showTaken
        size="lg"
        timeZone="Europe/London"
        locale="en-GB"
        defaultValue="2026-12-30T12:15:00Z"
        labels={{ left: (seats) => (seats === 1 ? "1 mat left" : `${seats} mats left`) }}
      />
    </div>
  );
}
