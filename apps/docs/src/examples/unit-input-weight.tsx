import { Field, FieldDescription, FieldLabel, UnitInput, unitSets } from "glowyx-ui";

export default function ParcelWeight() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Weight of the parcel</FieldLabel>
      <UnitInput units={unitSets.mass} defaultValue={{ amount: 2.5, unit: "kg" }} />
      <FieldDescription>Another unit converts the number.</FieldDescription>
    </Field>
  );
}
