"use client";

import {
  Field,
  FieldLabel,
  TimePicker,
  TimePickerContent,
  TimePickerList,
  TimePickerTrigger,
} from "glowyx-ui";
import { useState } from "react";

export default function TimePickerEndOfAMeeting() {
  const [start, setStart] = useState<string | null>("09:00");
  const [end, setEnd] = useState<string | null>("10:30");
  return (
    <div className="grid w-full max-w-md grid-cols-1 gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel>Starts</FieldLabel>
        <TimePicker
          name="start"
          locale="en-GB"
          value={start}
          onValueChange={(time) => {
            setStart(time);
            setEnd(null);
          }}
        >
          <TimePickerTrigger />
          <TimePickerContent />
        </TimePicker>
      </Field>
      <Field>
        <FieldLabel>Ends</FieldLabel>
        <TimePicker
          name="end"
          locale="en-GB"
          step={30}
          value={end}
          onValueChange={setEnd}
          disabled={!start}
        >
          <TimePickerTrigger />
          <TimePickerContent>
            <TimePickerList durationFrom={start ?? undefined} />
          </TimePickerContent>
        </TimePicker>
      </Field>
    </div>
  );
}
