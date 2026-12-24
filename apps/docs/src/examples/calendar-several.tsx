"use client";

import { Calendar } from "glowyx-ui";
import { useState } from "react";

const allowance = 5;

export default function CalendarSeveral() {
  const [days, setDays] = useState(["2026-12-23", "2026-12-24", "2026-12-28"]);
  return (
    <Calendar
      multiple
      maxSelected={allowance}
      value={days}
      onValueChange={setDays}
      weekStartsOn={1}
      aria-label="Days off"
      footer={
        <p className="px-2 text-muted-foreground text-sm" aria-live="polite">
          {allowance - days.length} of {allowance} days left
        </p>
      }
    />
  );
}
