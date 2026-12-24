"use client";

import {
  CalendarFrame,
  CalendarLegend,
  type CalendarMark,
  type CalendarTone,
  useCalendarMonths,
} from "glowyx-ui";
import { useState } from "react";

const kinds: Record<string, CalendarTone> = {
  Workshops: "chart-1",
  Deliveries: "chart-2",
  "Public holidays": "chart-3",
};

const plan: Record<string, readonly [kind: string, count: number][]> = {
  "2027-03-02": [["Workshops", 1]],
  "2027-03-04": [["Deliveries", 2]],
  "2027-03-10": [
    ["Workshops", 1],
    ["Deliveries", 1],
  ],
  "2027-03-16": [["Workshops", 2]],
  "2027-03-18": [["Deliveries", 3]],
  "2027-03-26": [["Public holidays", 1]],
  "2027-03-29": [["Public holidays", 1]],
};

const marksOf = (date: string): CalendarMark[] =>
  (plan[date] ?? []).map(([kind, count]) => ({
    tone: kinds[kind] ?? "default",
    label: kind,
    count,
  }));

const total = (kind: string) =>
  Object.values(plan)
    .flat()
    .reduce((sum, [one, count]) => (one === kind ? sum + count : sum), 0);

export default function CalendarPartsLegend() {
  const [day, setDay] = useState("2027-03-10");
  const calendar = useCalendarMonths({
    selected: day,
    onDayPress: setDay,
    dayState: (date) => ({ selected: date === day, marks: marksOf(date) }),
  });
  return (
    <CalendarFrame
      aria-label="Plan of the studio"
      calendar={calendar}
      footer={
        <CalendarLegend
          className="max-w-64"
          items={Object.entries(kinds).map(([label, tone]) => ({
            tone,
            label,
            count: total(label),
          }))}
        />
      }
    />
  );
}
