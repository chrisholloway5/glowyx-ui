"use client";

import { type CalendarMark, DateStrip } from "glowyx-ui";
import { useState } from "react";

const agenda: Record<string, string[]> = {
  "2026-12-21": ["09:30 Stand-up", "14:00 Budget for January"],
  "2026-12-22": ["11:00 Call with the printers"],
  "2026-12-24": ["10:00 Hand over to Amira", "12:30 Lunch with the team", "15:00 Office closes"],
  "2026-12-29": ["16:00 Dentist"],
};

const marks = (date: string): CalendarMark | undefined => {
  const count = agenda[date]?.length;
  return count ? { tone: "brand", label: "Events", count } : undefined;
};

export default function DateStripBasic() {
  const [day, setDay] = useState<string | null>("2026-12-24");
  const events = day ? agenda[day] : undefined;
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <DateStrip aria-label="Day" value={day} onValueChange={setDay} marks={marks} />
      <ul className="flex min-h-32 flex-col gap-2 px-2.5 text-sm">
        {events?.map((event) => (
          <li key={event} className="rounded-md bg-muted px-3 py-2 tabular-nums">
            {event}
          </li>
        )) ?? <li className="py-2 text-muted-foreground">Nothing planned</li>}
      </ul>
    </div>
  );
}
