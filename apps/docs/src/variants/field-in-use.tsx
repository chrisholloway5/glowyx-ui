import { Field, FieldInUse, FieldLabel, Input } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/field-in-use.ts";

export default function FieldInUseVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <FieldInUse size={size} by={{ id: "ben", name: "Ben Okafor" }}>
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input readOnly value="Spring catalogue" />
      </Field>
    </FieldInUse>
  );
}
