"use client";

import { Calendar, CalendarLegend, type CalendarMark } from "glowyx-ui";

const collections: Record<string, CalendarMark> = {
  "2027-03-04": { tone: "chart-1", label: "Paper" },
  "2027-03-11": { tone: "chart-2", label: "Glass" },
  "2027-03-18": { tone: "chart-1", label: "Paper" },
  "2027-04-01": { tone: "chart-1", label: "Paper" },
  "2027-04-08": { tone: "chart-2", label: "Glass" },
  "2027-04-15": { tone: "chart-1", label: "Paper" },
};

export default function CalendarTwoMonths() {
  return (
    <Calendar
      readOnly
      aria-label="Collection days"
      months={2}
      defaultMonth="2027-03"
      marks={(date) => collections[date]}
      footer={
        <CalendarLegend
          items={[
            { tone: "chart-1", label: "Paper" },
            { tone: "chart-2", label: "Glass" },
          ]}
        />
      }
    />
  );
}
