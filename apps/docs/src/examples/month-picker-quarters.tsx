import {
  Field,
  FieldDescription,
  FieldLabel,
  MonthPicker,
  MonthPickerContent,
  MonthPickerTrigger,
} from "glowyx-ui";

export default function MonthPickerQuarters() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>VAT return for</FieldLabel>
      <MonthPicker
        name="quarter"
        unit="quarter"
        fiscalYearStart={4}
        locale="en-GB"
        defaultValue="2026-Q2"
      >
        <MonthPickerTrigger />
        <MonthPickerContent />
      </MonthPicker>
      <FieldDescription>The year begins in April.</FieldDescription>
    </Field>
  );
}
