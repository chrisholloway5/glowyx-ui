import { Field, FieldLabel, NumberField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/number-field.ts";

export default function NumberFieldVariant({ size, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-56">
      <FieldLabel>Guests</FieldLabel>
      <NumberField size={size} defaultValue={2} min={1} max={10} locale="en-US" />
    </Field>
  );
}
