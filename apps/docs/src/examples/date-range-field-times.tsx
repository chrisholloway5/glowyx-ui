import { DateRangeField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateRangeFieldTimes() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-lg">
      <FieldLabel>Maintenance window</FieldLabel>
      <DateRangeField
        names={["opens", "closes"]}
        locale="en-GB"
        granularity="minute"
        minuteStep={15}
        maxDays={2}
        defaultValue={{ start: "2027-03-20T22:00", end: "2027-03-21T02:30" }}
        showLength
      />
      <FieldDescription>In the time zone of your servers.</FieldDescription>
      <FieldError />
    </Field>
  );
}
