import { DateField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateFieldBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Date of birth</FieldLabel>
      <DateField name="born" locale="en-GB" max="2026-12-24" />
      <FieldDescription>As in your passport.</FieldDescription>
      <FieldError />
    </Field>
  );
}
