"use client";

import {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerField,
  Field,
  FieldDescription,
  FieldLabel,
  formatDate,
  toWallTime,
} from "glowyx-ui";
import { useState } from "react";

export default function DateTimePickerZone() {
  const [zone, setZone] = useState("America/New_York");
  const [call, setCall] = useState<string | null>("2027-01-14T14:30:00Z");
  return (
    <Field className="w-full max-w-80">
      <FieldLabel>Call</FieldLabel>
      <DateTimePicker
        locale="en-GB"
        value={call}
        onValueChange={setCall}
        timeZone={zone}
        onTimeZoneChange={setZone}
        showTimeZoneSelect
      >
        <DateTimePickerField />
        <DateTimePickerContent />
      </DateTimePicker>
      <FieldDescription suppressHydrationWarning>
        {call
          ? `In London it is ${formatDate(toWallTime(call, "Europe/London"), {
              locale: "en-GB",
              dateStyle: "long",
              timeStyle: "short",
            })} then.`
          : "Choose when it starts."}
      </FieldDescription>
    </Field>
  );
}
