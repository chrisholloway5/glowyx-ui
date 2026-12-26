"use client";

import { DateTimePicker, DateTimePickerContent, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

export default function DateTimePickerClockChange() {
  const [start, setStart] = useState<string | null>("2026-10-25T01:30:00Z");
  return (
    <Field className="w-fit max-w-full">
      <FieldLabel>Start of the night shift</FieldLabel>
      <DateTimePicker
        locale="en-GB"
        timeZone="Europe/Berlin"
        step={30}
        value={start}
        onValueChange={setStart}
      >
        <DateTimePickerContent inline showNow={false} showClear={false} />
      </DateTimePicker>
      <p className="text-muted-foreground text-sm">
        Value: <code>{start ?? "null"}</code>
      </p>
    </Field>
  );
}
