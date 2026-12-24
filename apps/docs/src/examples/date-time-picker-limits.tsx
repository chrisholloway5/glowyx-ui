"use client";

import {
  DateTimePicker,
  DateTimePickerContent,
  DateTimePickerTrigger,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";

const isSunday = (date: string) => new Date(date).getUTCDay() === 0;
const isSaturday = (date: string) => new Date(date).getUTCDay() === 6;

export default function DateTimePickerLimits() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Bring your bike in</FieldLabel>
      <DateTimePicker
        name="bike"
        locale="en-GB"
        min="2027-03-02T11:00"
        max="2027-03-31"
        step={30}
        isDateDisabled={isSunday}
        // The workshop closes at noon on Saturdays.
        isTimeDisabled={(time, date) =>
          time < "09:00" || time > (isSaturday(date) ? "12:00" : "17:30")
        }
      >
        <DateTimePickerTrigger placeholder="Day and time" clearable />
        <DateTimePickerContent showNow={false} />
      </DateTimePicker>
      <FieldDescription>In March, from Tuesday the 2nd at 11:00.</FieldDescription>
    </Field>
  );
}
