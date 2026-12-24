import { Field, FieldLabel, MonthPicker, MonthPickerContent, MonthPickerTrigger } from "glowyx-ui";

export default function MonthPickerYear() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Year of birth</FieldLabel>
      <MonthPicker name="born" unit="year" locale="en-GB" min="1906" max="2026">
        <MonthPickerTrigger clearable placeholder="Not said" />
        <MonthPickerContent />
      </MonthPicker>
    </Field>
  );
}
