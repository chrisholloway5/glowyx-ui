import { Field, FieldDescription, FieldLabel, QuantityStepper } from "glowyx-ui";

export default function QuantityStepperByTheBox() {
  return (
    <Field name="bottles">
      <FieldLabel>Bottles</FieldLabel>
      <QuantityStepper step={6} max={48} />
      <FieldDescription>Six to a box. Type 7 and you get 12.</FieldDescription>
    </Field>
  );
}
