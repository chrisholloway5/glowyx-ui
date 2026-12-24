"use client";

import { SegmentedControl, SegmentedControlItem, TimeSlots } from "glowyx-ui";
import { useState } from "react";

// Every half hour from 9:00 to 17:30 in London, without those that somebody has.
const taken = [3, 4, 7, 8, 9, 15];
const free = Array.from({ length: 18 }, (_, i) => i)
  .filter((i) => !taken.includes(i))
  .map((i) => new Date(Date.UTC(2026, 11, 28, 9, i * 30)).toISOString());

export default function TimeSlotsGroups() {
  const [timeZone, setTimeZone] = useState("Europe/London");
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <SegmentedControl
        aria-label="Time zone"
        size="sm"
        value={timeZone}
        onValueChange={(zone) => setTimeZone(zone as string)}
      >
        <SegmentedControlItem value="Europe/London">London</SegmentedControlItem>
        <SegmentedControlItem value="Asia/Kolkata">Mumbai</SegmentedControlItem>
        <SegmentedControlItem value="Asia/Tokyo">Tokyo</SegmentedControlItem>
      </SegmentedControl>
      <TimeSlots date="2026-12-28" slots={free} timeZone={timeZone} locale="en-GB" />
    </div>
  );
}
