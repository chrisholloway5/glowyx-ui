import { DurationField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DurationFieldBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Time spent</FieldLabel>
      <DurationField name="minutes" locale="en-US" defaultValue={90} max={480} />
      <FieldDescription>Up to 8 hours a day.</FieldDescription>
      <FieldError />
    </Field>
  );
}
