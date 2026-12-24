"use client";

import { DateField, Field, FieldLabel } from "glowyx-ui";
import { CalendarClockIcon } from "lucide-react";
import { useState } from "react";

export default function DateFieldDateAndTime() {
  const [departure, setDeparture] = useState<string | null>("2026-12-24T14:30");
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Field>
        <FieldLabel>Departure, 24 hours</FieldLabel>
        <DateField
          granularity="minute"
          locale="en-GB"
          timeZone="Europe/London"
          prefix={<CalendarClockIcon aria-hidden="true" />}
          value={departure}
          onValueChange={setDeparture}
        />
      </Field>
      <Field>
        <FieldLabel>Departure, AM and PM</FieldLabel>
        <DateField
          granularity="minute"
          locale="en-US"
          timeZone="Europe/London"
          prefix={<CalendarClockIcon aria-hidden="true" />}
          value={departure}
          onValueChange={setDeparture}
        />
      </Field>
      <p className="text-muted-foreground text-sm">
        Value: <code>{departure ?? "null"}</code>
      </p>
    </div>
  );
}
