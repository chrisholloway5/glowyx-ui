"use client";

import { DateTextInput, Field, FieldError, FieldLabel, useToday } from "glowyx-ui";

export default function DateTextInputPast() {
  const today = useToday();
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>When did it happen?</FieldLabel>
      <DateTextInput
        name="incident"
        locale="en-GB"
        bias="past"
        max={today}
        labels={{
          example: () => "Try yesterday, last friday or 2 weeks ago",
          tooLate: () => "Enter a day up to today.",
        }}
      />
      <FieldError />
    </Field>
  );
}
