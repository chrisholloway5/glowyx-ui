import { RecipientsField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/recipients-field.ts";

const to = [{ name: "Ana Silva", address: "ana@example.com" }];

export default function RecipientsFieldVariant({ size, state }: CombinationOf<typeof entry>) {
  return (
    <RecipientsField
      size={size}
      disabled={state === "disabled"}
      defaultValue={state === "empty" ? {} : { to }}
    />
  );
}
