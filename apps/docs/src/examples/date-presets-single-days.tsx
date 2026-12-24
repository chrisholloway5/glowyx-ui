"use client";

import { addDays, type DatePresetOption, DatePresets, formatDate, startOfWeek } from "glowyx-ui";
import { useState } from "react";

const days: DatePresetOption[] = [
  { id: "today", label: "Today", date: (today) => today },
  { id: "tomorrow", label: "Tomorrow", date: (today) => addDays(today, 1) },
  { id: "monday", label: "Next Monday", date: (today) => addDays(startOfWeek(today, 1), 7) },
];

export default function DatePresetsSingleDays() {
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <h3 className="font-medium">Remind me</h3>
      <DatePresets
        orientation="horizontal"
        label="Remind me"
        presets={days}
        // A single day is a range from that day to itself.
        value={day === null ? null : { start: day, end: day }}
        onValueChange={({ start }) => setDay(start)}
      />
      <p className="text-muted-foreground" aria-live="polite">
        {day === null
          ? "No reminder is set."
          : `We'll write to you on ${formatDate(day, { locale: "en-GB", dateStyle: "full" })}.`}
      </p>
    </div>
  );
}
