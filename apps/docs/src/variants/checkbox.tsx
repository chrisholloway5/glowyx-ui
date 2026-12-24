import { Checkbox, Field, FieldLabel } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/checkbox.ts";

export default function CheckboxVariant({ checked, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"}>
      <FieldLabel>
        <Checkbox defaultChecked={checked === "checked"} indeterminate={checked === "in part"} />
        Send receipts
      </FieldLabel>
    </Field>
  );
}
