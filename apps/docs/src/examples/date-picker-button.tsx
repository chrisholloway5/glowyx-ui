"use client";

import {
  DatePicker,
  DatePickerContent,
  DatePickerTrigger,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";

export default function DatePickerButton() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Pick-up</FieldLabel>
      <DatePicker
        locale="en-GB"
        defaultValue="2027-01-08"
        min="2027-01-04"
        max="2027-01-22"
        // Sundays, when the shop is closed.
        isDateDisabled={(date) => new Date(date).getUTCDay() === 0}
      >
        <DatePickerTrigger dateStyle="full" clearable />
        <DatePickerContent />
      </DatePicker>
      <FieldDescription>4 to 22 January, not on Sundays.</FieldDescription>
    </Field>
  );
}
