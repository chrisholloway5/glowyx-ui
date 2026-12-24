import { Field, FieldDescription, FieldError, FieldLabel, TimeField } from "glowyx-ui";

export default function TimeFieldSeconds() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Crossed the finish line at</FieldLabel>
      <TimeField
        name="finish"
        granularity="second"
        locale="en-GB"
        defaultValue="11:42:07"
        clearable
      />
      <FieldDescription>The time of day on the race clock.</FieldDescription>
      <FieldError />
    </Field>
  );
}
