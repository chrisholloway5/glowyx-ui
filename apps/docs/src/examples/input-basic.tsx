import { Field, FieldLabel, Input } from "glowyx-ui";

export default function InputBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Email</FieldLabel>
      <Input type="email" autoComplete="email" placeholder="you@example.com" />
    </Field>
  );
}
