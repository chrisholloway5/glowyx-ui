import { Checkbox, Field, FieldDescription, FieldLabel } from "glowyx-ui";

export default function CheckboxDescription() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>
        <Checkbox name="terms" /> Accept the terms
      </FieldLabel>
      <FieldDescription>You can leave at any time.</FieldDescription>
    </Field>
  );
}
