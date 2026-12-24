import {
  DateRangePicker,
  DateRangePickerContent,
  DateRangePickerTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";

export default function DateRangePickerPresets() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Orders from</FieldLabel>
      <DateRangePicker
        locale="en-GB"
        defaultValue={{ start: "2026-11-01", end: "2026-11-30" }}
        min="2025-01-01"
      >
        <DateRangePickerTrigger clearable />
        <DateRangePickerContent presets />
      </DateRangePicker>
    </Field>
  );
}
