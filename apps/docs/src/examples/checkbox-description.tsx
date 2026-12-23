import { Checkbox, Field, FieldDescription, FieldItem, FieldLabel } from "glowyx-ui";

export default function CheckboxDescription() {
  return (
    <Field className="w-full max-w-sm">
      <FieldItem>
        <FieldLabel>
          <Checkbox name="terms" /> Accept the terms
        </FieldLabel>
        <FieldDescription>You can leave at any time.</FieldDescription>
      </FieldItem>
    </Field>
  );
}
