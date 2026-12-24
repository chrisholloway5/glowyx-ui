"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  TimePicker,
  TimePickerContent,
  TimePickerField,
  TimePickerList,
} from "glowyx-ui";

const isBreak = (time: string) => time > "14:00" && time < "18:00";
const lastTables = ["19:30", "20:00"];

export default function TimePickerOpeningHours() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Table for two</FieldLabel>
      <TimePicker
        name="table"
        locale="en-GB"
        min="12:00"
        max="21:30"
        step={30}
        isTimeDisabled={isBreak}
        required
      >
        <TimePickerField strictStep />
        <TimePickerContent>
          <TimePickerList
            getTimeDescription={(time) =>
              isBreak(time) ? "closed" : lastTables.includes(time) ? "last table" : undefined
            }
          />
        </TimePickerContent>
      </TimePicker>
      <FieldDescription>
        The kitchen is open from 12:00 to 14:00 and 18:00 to 21:30.
      </FieldDescription>
      <FieldError />
    </Field>
  );
}
