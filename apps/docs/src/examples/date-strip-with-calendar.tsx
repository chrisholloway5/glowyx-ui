"use client";

import { DateStrip } from "glowyx-ui";
import { useState } from "react";

export default function DateStripWithCalendar() {
  const [day, setDay] = useState<string | null>("2026-12-24");
  return (
    <DateStrip
      aria-label="Day of the report"
      withCalendar
      value={day}
      onValueChange={setDay}
      min="2026-01-01"
      max="2027-12-31"
    />
  );
}
