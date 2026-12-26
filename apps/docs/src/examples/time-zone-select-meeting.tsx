"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  formatDate,
  TimeZoneSelect,
  toWallTime,
} from "glowyx-ui";
import { useState } from "react";

const meeting = "2027-07-06T14:00:00Z";

export default function TimeZoneSelectMeeting() {
  const [zone, setZone] = useState<string | null>("America/New_York");
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Show the meeting in</FieldLabel>
      <TimeZoneSelect value={zone} onValueChange={setZone} at={meeting} locale="en-GB" />
      <FieldDescription suppressHydrationWarning>
        {zone
          ? `It starts there on ${formatDate(toWallTime(meeting, zone), {
              locale: "en-GB",
              dateStyle: "long",
              timeStyle: "short",
            })}.`
          : "Choose a zone to see when it starts there."}
      </FieldDescription>
    </Field>
  );
}
