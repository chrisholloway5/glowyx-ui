import { Field, FieldLabel, NumberField } from "glowyx-ui";

export default function NumberFieldCurrency() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Price</FieldLabel>
      <NumberField
        name="price"
        defaultValue={25}
        min={0}
        step={0.5}
        locale="en-US"
        format={{ style: "currency", currency: "USD" }}
      />
    </Field>
  );
}
