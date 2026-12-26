"use client";

import { addDays, DayHeading, ScrollArea, useToday } from "glowyx-ui";

const visits = ["Boiler service", "Window seals", "Garden gate", "Smoke alarms", "Loft ladder"];

export default function DayHeadingSticky() {
  const today = useToday();
  if (!today) return null;
  return (
    <ScrollArea
      aria-label="Visits"
      className="h-72 w-full max-w-sm rounded-lg border border-border bg-background"
    >
      {[0, 1, 2, 12].map((daysAgo) => (
        <section key={daysAgo} className="px-4 pb-4">
          <DayHeading date={addDays(today, -daysAgo)} locale="en-GB" sticky>
            {visits.length}
          </DayHeading>
          <ul className="divide-y divide-border text-sm">
            {visits.map((visit) => (
              <li key={visit} className="py-3">
                {visit}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </ScrollArea>
  );
}
