import { Field, FieldDescription, FieldLabel, NumberField, NumberScrub } from "glowyx-ui";

export default function NumberScrubLabel() {
  return (
    <Field name="budget" className="w-full max-w-56">
      <FieldLabel>
        <NumberScrub pixelsPerStep={4}>Daily budget</NumberScrub>
      </FieldLabel>
      <NumberField
        defaultValue={250}
        min={0}
        step={5}
        largeStep={50}
        locale="en-US"
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      />
      <FieldDescription>Type it, or drag the label.</FieldDescription>
    </Field>
  );
}
