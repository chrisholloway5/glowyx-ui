import { DateRangeField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateRangeFieldBasic() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Your stay</FieldLabel>
      <DateRangeField
        names={["from", "to"]}
        locale="en-GB"
        min="2027-03-01"
        max="2027-10-31"
        minDays={3}
        defaultValue={{ start: "2027-03-18", end: "2027-03-23" }}
        showLength
        clearable
      />
      <FieldDescription>From March to October, two nights at least.</FieldDescription>
      <FieldError />
    </Field>
  );
}
