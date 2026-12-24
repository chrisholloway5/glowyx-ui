"use client";

import { WeekCalendar } from "glowyx-ui";
import { useState } from "react";

const booked: Record<string, number> = {
  "2026-11-30": 40,
  "2026-12-07": 38.5,
  "2026-12-14": 32,
  "2026-12-21": 12,
};

export default function WeekPickerHours() {
  const [week, setWeek] = useState<string | null>("2026-W51");
  return (
    <WeekCalendar
      aria-label="Week to fill in"
      value={week}
      onValueChange={setWeek}
      defaultMonth="2026-12"
      max="2026-12-27"
      getWeekDescription={({ start }) => (booked[start] ? `${booked[start]} hours` : undefined)}
    />
  );
}
