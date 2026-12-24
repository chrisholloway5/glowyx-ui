import { DateWheel, Field, FieldError, FieldLabel } from "glowyx-ui";

export default function WheelPickerDate() {
  return (
    <Field className="w-fit">
      <FieldLabel>Date of birth</FieldLabel>
      <DateWheel
        name="birthday"
        locale="en-GB"
        required
        startValue="1995-06-15"
        min="1920-01-01"
        max="2026-12-31"
      />
      <FieldError />
    </Field>
  );
}
