import { Field, FieldDescription, FieldLabel, TimeWheel } from "glowyx-ui";

export default function WheelPickerTime() {
  return (
    <Field className="w-fit">
      <FieldLabel>Alarm</FieldLabel>
      <TimeWheel name="alarm" locale="en-US" defaultValue="06:45" />
      <FieldDescription>Rings on every weekday.</FieldDescription>
    </Field>
  );
}
