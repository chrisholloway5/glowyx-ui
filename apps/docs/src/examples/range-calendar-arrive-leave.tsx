"use client";

import { type DateRange, daysBetween, RangeCalendar } from "glowyx-ui";
import { useState } from "react";

/** The nights that somebody else sleeps there. */
const takenNights = ["2027-06-11", "2027-06-12", "2027-06-18", "2027-06-19", "2027-06-20"];

export default function RangeCalendarArriveLeave() {
  const [stay, setStay] = useState<DateRange | null>(null);
  const nights = stay?.start && stay.end ? daysBetween(stay.start, stay.end) : 0;
  return (
    <RangeCalendar
      aria-label="Nights in the cabin"
      months={1}
      defaultMonth="2027-06"
      allowSingleDay={false}
      value={stay}
      onValueChange={setStay}
      // On the day of a taken night one can still leave.
      isDateDisabled={(date, { anchor }) =>
        takenNights.includes(date) && !(anchor && date > anchor)
      }
      footer={
        <p className="min-h-5 px-2 text-muted-foreground text-sm" aria-live="polite">
          {nights > 0 && `${nights} ${nights === 1 ? "night" : "nights"}`}
        </p>
      }
    />
  );
}
