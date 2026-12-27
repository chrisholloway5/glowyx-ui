import { Field, FieldDescription, FieldError, FieldLabel, TimeRangeField } from "glowyx-ui";

export default function TimeRangeFieldNight() {
  return (
    <Field name="shift" validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Night shift</FieldLabel>
      <TimeRangeField
        locale="en-GB"
        defaultValue={{ start: "22:00", end: "06:15" }}
        allowOvernight
        maxDuration={600}
        showDuration
      />
      <FieldDescription>Ten hours at most.</FieldDescription>
      <FieldError />
    </Field>
  );
}
