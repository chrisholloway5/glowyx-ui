import { Field, FieldDescription, FieldError, FieldLabel, Input } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/field.ts";

export default function FieldVariant({ description, state }: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-64">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" defaultValue="ana@" />
      {description ? <FieldDescription>We send receipts here.</FieldDescription> : null}
      {state === "invalid" ? <FieldError match>Enter the whole address.</FieldError> : null}
    </Field>
  );
}
