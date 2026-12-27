import { Button, FloatingField, Form, Input, PasswordField } from "glowyx-ui";

export default function FloatingLabelBasic() {
  return (
    <Form aria-label="Sign in" className="w-full max-w-sm">
      <FloatingField name="email" label="Email">
        <Input type="email" required autoComplete="email" placeholder="you@example.com" />
      </FloatingField>
      <FloatingField name="password" label="Password">
        <PasswordField required autoComplete="current-password" />
      </FloatingField>
      <Button type="submit">Sign in</Button>
    </Form>
  );
}
