import { Field, FieldDescription, FieldError, FieldLabel, TimeField } from "glowyx-ui";

export default function TimeFieldNight() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Start of the backup</FieldLabel>
      <TimeField
        name="backup"
        locale="en-GB"
        defaultValue="23:30"
        min="22:00"
        max="06:00"
        minuteStep={30}
      />
      <FieldDescription>At night, from 22:00 to 06:00.</FieldDescription>
      <FieldError />
    </Field>
  );
}
