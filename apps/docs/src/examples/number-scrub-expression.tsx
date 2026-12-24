import { Field, FieldDescription, FieldLabel, NumberFieldCompact } from "glowyx-ui";

export default function NumberScrubExpression() {
  return (
    <Field className="w-full max-w-56">
      <FieldLabel>Column width</FieldLabel>
      <NumberFieldCompact handle="W" unit="px" expression defaultValue={960} min={0} />
      <FieldDescription>Try 960/12-16 and press Enter.</FieldDescription>
    </Field>
  );
}
