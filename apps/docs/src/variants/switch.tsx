import { Field, FieldLabel, Switch } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/switch.ts";

export default function SwitchVariant({ checked, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"}>
      <FieldLabel>
        <Switch defaultChecked={checked === "on"} /> Wi-Fi
      </FieldLabel>
    </Field>
  );
}
