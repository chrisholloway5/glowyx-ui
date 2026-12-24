import { Field, FieldLabel, PasswordField } from "glowyx-ui";

export default function PasswordFieldBasic() {
  return (
    <Field name="password" className="w-full max-w-sm">
      <FieldLabel>Password</FieldLabel>
      <PasswordField required />
    </Field>
  );
}
