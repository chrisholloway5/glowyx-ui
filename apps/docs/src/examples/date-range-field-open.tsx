import { DateRangeField, Field, FieldDescription, FieldError, FieldLabel } from "glowyx-ui";

export default function DateRangeFieldOpen() {
  return (
    <Field validationMode="onBlur" className="w-full max-w-sm">
      <FieldLabel>Price list valid</FieldLabel>
      <DateRangeField
        names={["validFrom", "validUntil"]}
        locale="en-GB"
        allowOpen
        defaultValue={{ start: "2027-01-01", end: null }}
      />
      <FieldDescription>Without an end it is valid until you replace it.</FieldDescription>
      <FieldError />
    </Field>
  );
}
