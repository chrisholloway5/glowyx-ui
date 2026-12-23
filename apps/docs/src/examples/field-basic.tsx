import { Field, FieldDescription, FieldLabel, Input } from "glowyx-ui";

export default function FieldBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" autoComplete="email" placeholder="you@example.com" />
      <FieldDescription>We send receipts here.</FieldDescription>
    </Field>
  );
}
