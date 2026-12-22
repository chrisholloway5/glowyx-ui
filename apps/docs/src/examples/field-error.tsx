import { Field, FieldError, FieldLabel, Input } from "glowyx-ui";

export default function FieldErrorExample() {
  return (
    <Field invalid className="w-full max-w-sm">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" autoComplete="email" defaultValue="ada@example" />
      <FieldError match>Enter an email address, like you@example.com.</FieldError>
    </Field>
  );
}
