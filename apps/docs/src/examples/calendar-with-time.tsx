"use client";

import { Button, Calendar, Field, FieldLabel, formatDate, TimeField } from "glowyx-ui";
import { useState } from "react";

export default function CalendarWithTime() {
  const [day, setDay] = useState<string | null>("2027-03-18");
  const [time, setTime] = useState<string | null>("14:30");
  return (
    <div className="flex w-64 max-w-full flex-col gap-4">
      <Calendar aria-label="Day of the call" value={day} onValueChange={setDay} required />
      <Field>
        <FieldLabel>Time</FieldLabel>
        <TimeField value={time} onValueChange={setTime} minuteStep={15} />
      </Field>
      <Button disabled={!day || !time} suppressHydrationWarning>
        {day && time
          ? `Book ${formatDate(`${day}T${time}`, { locale: "en-GB", timeStyle: "short" })}`
          : "Choose a day and a time"}
      </Button>
    </div>
  );
}
