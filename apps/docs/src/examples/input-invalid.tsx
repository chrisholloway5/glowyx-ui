import { Field, FieldError, FieldLabel, Input } from "glowyx-ui";

export default function InputInvalid() {
  return (
    <Field invalid className="w-full max-w-sm">
      <FieldLabel>Username</FieldLabel>
      <Input defaultValue="glowyx ui" />
      <FieldError match>Use letters, numbers and hyphens only.</FieldError>
    </Field>
  );
}
