import { Field, FieldDescription, FieldLabel, NumberField } from "glowyx-ui";

export default function NumberFieldBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Guests</FieldLabel>
      <NumberField name="guests" defaultValue={2} min={1} max={10} locale="en-US" />
      <FieldDescription>Up to ten.</FieldDescription>
    </Field>
  );
}
