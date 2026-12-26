"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  PasswordField,
  PasswordStrength,
  passwordRule,
} from "glowyx-ui";
import { useState } from "react";

export default function PasswordStrengthValidated() {
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  // The same for both: what is shown, and what is checked.
  const policy = { context: [name], minLength: 12 };
  return (
    <Form aria-label="New account" className="w-full max-w-sm" onFormSubmit={() => setSaved(true)}>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required autoComplete="name" value={name} onValueChange={setName} />
        <FieldError />
      </Field>
      <Field name="password" validate={passwordRule(2, policy)}>
        <FieldLabel>Password</FieldLabel>
        <PasswordField
          required
          autoComplete="new-password"
          passwordRules="minlength: 12;"
          onValueChange={() => setSaved(false)}
        />
        <FieldError />
        <PasswordStrength {...policy} />
      </Field>
      <Button type="submit" className="self-start">
        Create account
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {saved && "Your account is there."}
      </p>
    </Form>
  );
}
