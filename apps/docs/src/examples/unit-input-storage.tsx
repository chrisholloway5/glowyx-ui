import { Field, FieldDescription, FieldLabel, UnitInput, unitSets } from "glowyx-ui";

const sizes = unitSets.storage.filter(({ value }) => ["MB", "GB", "TB"].includes(value));

export default function StorageQuota() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Storage for each person</FieldLabel>
      <UnitInput
        units={sizes}
        defaultValue={{ amount: 50, unit: "GB" }}
        // Nobody who corrects MB to GB wants 0.05 of them.
        unitChange="keep"
        min={0}
        step={{ MB: 100, GB: 10, TB: 1 }}
        steppers
      />
      <FieldDescription>The number stays when the unit changes.</FieldDescription>
    </Field>
  );
}
