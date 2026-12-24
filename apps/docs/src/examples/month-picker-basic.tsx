import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  MonthPicker,
  MonthPickerContent,
  MonthPickerField,
} from "glowyx-ui";

export default function MonthPickerBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Billing month</FieldLabel>
      <MonthPicker name="month" locale="en-GB" defaultValue="2026-12" min="2024-03">
        <MonthPickerField />
        <MonthPickerContent />
      </MonthPicker>
      <FieldDescription>Invoices go back to March 2024.</FieldDescription>
      <FieldError />
    </Field>
  );
}
