"use client";

import { Field, FieldDescription, FieldLabel, WeekdayPicker } from "glowyx-ui";

export default function WeekdayPickerSingle() {
  return (
    <Field name="reportDay" className="w-full max-w-md">
      <FieldLabel>Weekly report</FieldLabel>
      <WeekdayPicker
        multiple={false}
        dayStyle="long"
        size="sm"
        locale="en-GB"
        defaultValue={1}
        isDayDisabled={(day) => day === 0}
      />
      <FieldDescription>It is sent at 8:00. There is none on Sundays.</FieldDescription>
    </Field>
  );
}
