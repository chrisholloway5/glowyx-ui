import { Field, FieldLabel, Fieldset, FieldsetLegend, Input } from "glowyx-ui";

export default function FieldFieldset() {
  return (
    <Fieldset className="w-full max-w-sm">
      <FieldsetLegend>Shipping address</FieldsetLegend>
      <Field>
        <FieldLabel>Street</FieldLabel>
        <Input autoComplete="street-address" />
      </Field>
      <Field>
        <FieldLabel>City</FieldLabel>
        <Input autoComplete="address-level2" />
      </Field>
    </Fieldset>
  );
}
