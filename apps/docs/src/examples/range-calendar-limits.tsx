"use client";

import { Field, FieldDescription, FieldLabel, RangeCalendar } from "glowyx-ui";

const booked = [
  { start: "2027-05-01", end: "2027-05-05" },
  { start: "2027-05-24", end: "2027-05-28" },
];

export default function RangeCalendarLimits() {
  return (
    <Field className="w-fit max-w-full">
      <FieldLabel>Hire a camper van</FieldLabel>
      <RangeCalendar
        names={["from", "to"]}
        min="2027-04-15"
        max="2027-09-30"
        minDays={3}
        maxDays={14}
        isDateDisabled={booked}
        defaultMonth="2027-05"
        getDayDescription={(date) =>
          booked.some(({ start, end }) => date >= start && date <= end) ? "Booked" : undefined
        }
      />
      <FieldDescription>3 to 14 days, from 15 April to 30 September.</FieldDescription>
    </Field>
  );
}
