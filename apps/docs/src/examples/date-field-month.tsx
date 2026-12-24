import { DateField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateFieldMonth() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Member since</FieldLabel>
      <DateField
        name="since"
        granularity="month"
        locale="en-GB"
        defaultValue="2019-04"
        max="2026-12"
      />
      <FieldDescription>Month and year, as on your card.</FieldDescription>
      <FieldError />
    </Field>
  );
}
