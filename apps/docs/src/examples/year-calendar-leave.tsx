"use client";

import { YearCalendar, type YearCalendarSpan } from "glowyx-ui";
import { useState } from "react";

const holidays = ["2026-01-01", "2026-04-03", "2026-04-06", "2026-05-04", "2026-05-25"];

const booked: YearCalendarSpan[] = [
  { start: "2026-04-01", end: "2026-04-08", tone: "success", label: "Leave" },
  { start: "2026-07-27", end: "2026-08-07", tone: "success", label: "Leave" },
  { start: "2026-02-16", end: "2026-02-18", tone: "error", label: "Ill" },
];

export default function YearCalendarLeave() {
  const [spans, setSpans] = useState(booked);
  return (
    <YearCalendar
      aria-label="Days off of Ines Duarte"
      className="w-full"
      locale="en-GB"
      size="sm"
      defaultYear={2026}
      marks={(date) =>
        holidays.includes(date) ? { tone: "brand", label: "Public holiday" } : null
      }
      spans={spans}
      legend
      selection="range"
      // Nothing stays chosen: the days become leave that waits for an answer.
      value={null}
      onValueChange={(range) =>
        setSpans((spans) => [...spans, { ...range, tone: "warning", label: "Asked for" }])
      }
    />
  );
}
