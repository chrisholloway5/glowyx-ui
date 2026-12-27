"use client";

import {
  type Appointment,
  AppointmentPicker,
  availableSpans,
  Button,
  Countdown,
  Field,
  FieldLabel,
  Input,
  type WeeklyHours,
} from "glowyx-ui";
import { useState } from "react";

const day = [{ start: "09:00", end: "15:00" }];
const hours: WeeklyHours = {
  timeZone: "Europe/London",
  week: { 1: day, 2: day, 3: day, 4: day, 5: day },
};

export default function AppointmentPickerHold() {
  const [value, setValue] = useState<Appointment | null>(null);
  const [until, setUntil] = useState(0);
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <AppointmentPicker
        aria-label="Visit to the flat"
        locale="en-GB"
        timeZone="Europe/London"
        getSlots={async (range) => availableSpans(hours, range, { duration: 60 })}
        // Your server keeps the time and says until when. Let it go when signal is aborted.
        reserve={async () => {
          await new Promise((done) => setTimeout(done, 700));
          setUntil(Date.now() + 5 * 60_000);
        }}
        value={value}
        onValueChange={setValue}
      />
      {value && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field name="email" className="min-w-0 flex-1 basis-52">
            <FieldLabel>Your email</FieldLabel>
            <Input type="email" autoComplete="email" />
          </Field>
          <Button type="submit">Book the visit</Button>
          <p className="m-0 w-full text-muted-foreground text-sm">
            Kept for you for{" "}
            <Countdown
              aria-label="Time left"
              to={until}
              units={["minute", "second"]}
              onEnd={() => setValue(null)}
            />
          </p>
        </form>
      )}
    </div>
  );
}
