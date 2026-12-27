"use client";

import { Field, FieldLabel, type Weekday, WeekdayPicker } from "glowyx-ui";
import { useState } from "react";

export default function WeekdayPickerShortcuts() {
  const [days, setDays] = useState<Weekday[]>([0, 6]);
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Water the greenhouse</FieldLabel>
      <WeekdayPicker locale="en-GB" value={days} onValueChange={setDays} shortcuts />
      <p role="status" className="text-muted-foreground text-sm">
        {days.length === 1 ? "Once a week" : `${days.length || "No"} times a week`}
      </p>
    </Field>
  );
}
