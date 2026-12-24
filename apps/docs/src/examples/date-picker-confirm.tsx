"use client";

import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";
import { useState } from "react";

export default function DatePickerConfirm() {
  const [launch, setLaunch] = useState<string | null>("2027-03-18");
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Launch</FieldLabel>
      <DatePicker locale="en-GB" needsConfirm value={launch} onValueChange={setLaunch}>
        <DatePickerField />
        <DatePickerContent />
      </DatePicker>
      <FieldDescription>Everybody on the team is told of a new date.</FieldDescription>
    </Field>
  );
}
