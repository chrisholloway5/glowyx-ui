import { UnitInput, unitSets } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type unitInput from "../content/items/unit-input.ts";

const kilograms = unitSets.mass.slice(0, 1);

export default function UnitInputVariant({
  size,
  variant,
  unit,
  steppers,
  state,
}: CombinationOf<typeof unitInput>) {
  return (
    <UnitInput
      aria-label="Weight"
      placeholder="Weight"
      locale="en"
      units={unit === "select" ? unitSets.mass : kilograms}
      size={size}
      variant={variant}
      steppers={steppers === "yes"}
      defaultValue={{ amount: state === "default" ? null : 2.5, unit: "kg" }}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-60"
    />
  );
}
