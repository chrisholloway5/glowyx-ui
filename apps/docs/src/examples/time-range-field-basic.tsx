import { Field, FieldDescription, FieldError, FieldLabel, TimeRangeField } from "glowyx-ui";

export default function TimeRangeFieldBasic() {
  return (
    <Field name="hours" validationMode="onBlur" className="w-full max-w-xs">
      <FieldLabel>Working hours</FieldLabel>
      <TimeRangeField
        names={["from", "to"]}
        locale="en-GB"
        defaultValue={{ start: "09:00", end: "17:30" }}
        minDuration={60}
        showDuration
        clearable
      />
      <FieldDescription>Move the start, and the end comes along.</FieldDescription>
      <FieldError />
    </Field>
  );
}
