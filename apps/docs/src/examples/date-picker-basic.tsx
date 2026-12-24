import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "glowyx-ui";

export default function DatePickerBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-64">
      <FieldLabel>Delivery</FieldLabel>
      <DatePicker name="delivery" locale="en-GB" min="2026-12-24">
        <DatePickerField />
        <DatePickerContent />
      </DatePicker>
      <FieldDescription>From 24 December on.</FieldDescription>
      <FieldError />
    </Field>
  );
}
