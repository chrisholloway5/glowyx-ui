"use client";

import { addDays, Calendar, Field, FieldDescription, FieldLabel, useToday } from "glowyx-ui";

const isSunday = (date: string) => new Date(date).getUTCDay() === 0;

export default function CalendarLimits() {
  const today = useToday();
  const last = today && addDays(today, 90);
  return (
    <Field name="visit" className="w-fit">
      <FieldLabel>Day of your visit</FieldLabel>
      <Calendar
        required
        min={today}
        max={last}
        isDateDisabled={isSunday}
        getDayDescription={(date) => (isSunday(date) ? "Closed on Sundays" : undefined)}
      />
      <FieldDescription>Within 90 days. We are closed on Sundays.</FieldDescription>
    </Field>
  );
}
