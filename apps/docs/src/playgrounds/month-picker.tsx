import { Field, FieldLabel, MonthPicker, MonthPickerContent, MonthPickerTrigger } from "glowyx-ui";

export default function Page() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Report for</FieldLabel>
      <MonthPicker locale="en-GB">
        <MonthPickerTrigger />
        <MonthPickerContent />
      </MonthPicker>
    </Field>
  );
}
