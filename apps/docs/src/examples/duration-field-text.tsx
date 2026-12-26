import { DurationField, Field, FieldError, FieldLabel } from "glowyx-ui";

export default function DurationFieldText() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Estimate</FieldLabel>
      <DurationField name="minutes" entry="text" locale="en-US" step={15} clearable />
      <FieldError />
    </Field>
  );
}
