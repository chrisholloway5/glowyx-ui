import { DateRangeField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateRangeFieldLocked() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Spring campaign</FieldLabel>
      <DateRangeField
        names={["start", "end"]}
        locale="en-GB"
        locked="start"
        min="2027-03-18"
        defaultValue={{ start: "2027-03-01", end: "2027-04-11" }}
        showLength
        required
      />
      <FieldDescription>It is running, so only its end can still be moved.</FieldDescription>
      <FieldError />
    </Field>
  );
}
