"use client";

import {
  addDays,
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerField,
  type DatePresetOption,
  DatePresets,
  Field,
  FieldLabel,
} from "glowyx-ui";

const days: DatePresetOption[] = [
  { id: "today", label: "Today", date: (today) => today },
  { id: "tomorrow", label: "Tomorrow", date: (today) => addDays(today, 1) },
  { id: "week", label: "In a week", date: (today) => addDays(today, 7) },
];

export default function DatePickerPresets() {
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Remind me</FieldLabel>
      <DatePicker locale="en-GB">
        <DatePickerField clearable />
        <DatePickerContent className="sm:flex-row">
          <DatePresets
            presets={days}
            label="Ready days"
            className="content-start border-border max-sm:border-b max-sm:pb-2 sm:w-32 sm:border-e sm:pe-2"
          />
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    </Field>
  );
}
