import { Field, FieldDescription, FieldError, FieldLabel, TimeRangeField } from "glowyx-ui";

export default function TimeRangeFieldWithList() {
  return (
    <Field name="meeting" validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Planning meeting</FieldLabel>
      <TimeRangeField
        withList
        showDuration
        locale="en-US"
        min="08:00"
        max="18:00"
        maxDuration={180}
        defaultValue={{ start: "10:00", end: "10:45" }}
      />
      <FieldDescription>Try pasting “1 to 2:30”.</FieldDescription>
      <FieldError />
    </Field>
  );
}
