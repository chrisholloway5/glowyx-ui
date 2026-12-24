import { Field, FieldDescription, FieldError, FieldLabel, TimeField } from "glowyx-ui";

export default function TimeFieldBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Wake-up call</FieldLabel>
      <TimeField name="call" locale="en-US" />
      <FieldDescription>We ring your room at this time.</FieldDescription>
      <FieldError />
    </Field>
  );
}
