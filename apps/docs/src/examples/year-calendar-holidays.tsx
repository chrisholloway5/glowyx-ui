"use client";

import { YearCalendar } from "glowyx-ui";

const holidays: Record<string, string> = {
  "2026-01-01": "New Year's Day",
  "2026-04-03": "Good Friday",
  "2026-04-06": "Easter Monday",
  "2026-05-04": "Early May bank holiday",
  "2026-05-25": "Spring bank holiday",
  "2026-08-31": "Summer bank holiday",
  "2026-12-25": "Christmas Day",
  "2026-12-28": "Boxing Day, a day off on the Monday",
  "2027-01-01": "New Year's Day",
  "2027-03-26": "Good Friday",
  "2027-03-29": "Easter Monday",
  "2027-05-03": "Early May bank holiday",
  "2027-05-31": "Spring bank holiday",
  "2027-08-30": "Summer bank holiday",
  "2027-12-27": "Christmas Day, a day off on the Monday",
  "2027-12-28": "Boxing Day, a day off on the Tuesday",
};

export default function YearCalendarHolidays() {
  return (
    <YearCalendar
      aria-label="Public holidays in England"
      className="w-full"
      locale="en-GB"
      defaultYear={2026}
      min="2026-01-01"
      max="2027-12-31"
      marks={(date) => {
        const name = holidays[date];
        return name ? { tone: "brand", label: "Public holiday", name } : null;
      }}
      legend
    />
  );
}
