import { ConditionalFields, Field, FieldLabel, Input } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type conditionalFields from "../content/items/conditional-fields.ts";

export default function ConditionalFieldsVariant({
  variant,
  content,
}: CombinationOf<typeof conditionalFields>) {
  return (
    <ConditionalFields when variant={variant} className="w-60">
      <Field>
        <FieldLabel>Street and number</FieldLabel>
        <Input />
      </Field>
      {content === "several fields" && (
        <Field>
          <FieldLabel>City</FieldLabel>
          <Input />
        </Field>
      )}
    </ConditionalFields>
  );
}
