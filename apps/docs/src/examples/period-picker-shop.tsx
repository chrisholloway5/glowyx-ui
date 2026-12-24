"use client";

import {
  dateRangePresets,
  Field,
  FieldLabel,
  PeriodPicker,
  PeriodPickerContent,
  PeriodPickerTrigger,
} from "glowyx-ui";

const weeks = dateRangePresets.filter(({ id }) => id.endsWith("week") || id === "last-7-days");

export default function PeriodPickerShop() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Takings</FieldLabel>
      <PeriodPicker
        locale="en-GB"
        presets={weeks}
        compareOptions={["same-weekdays", "previous-period", "custom"]}
        defaultValue={{ preset: "last-week", compare: "same-weekdays" }}
        min="2024-01-01"
      >
        <PeriodPickerTrigger layout="two-lines" className="w-full" />
        <PeriodPickerContent />
      </PeriodPicker>
    </Field>
  );
}
