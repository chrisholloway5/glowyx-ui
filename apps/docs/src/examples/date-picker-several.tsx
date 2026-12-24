"use client";

import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerFooter,
  DatePickerTrigger,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";

export default function DatePickerSeveral() {
  const [days, setDays] = useState(["2027-04-01", "2027-04-06", "2027-04-09"]);
  return (
    <Field className="w-full max-w-80">
      <FieldLabel>Days off</FieldLabel>
      <DatePicker
        multiple
        maxSelected={10}
        locale="en-GB"
        name="off"
        value={days}
        onValueChange={setDays}
      >
        <DatePickerTrigger />
        <DatePickerContent>
          <DatePickerCalendar />
          <DatePickerFooter />
        </DatePickerContent>
      </DatePicker>
      <FieldDescription>{10 - days.length} of 10 left.</FieldDescription>
    </Field>
  );
}
