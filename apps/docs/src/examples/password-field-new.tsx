"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  PasswordField,
} from "glowyx-ui";
import { useState } from "react";

export default function PasswordFieldNew() {
  const [saved, setSaved] = useState(false);
  return (
    <Form aria-label="New password" className="w-full max-w-sm" onFormSubmit={() => setSaved(true)}>
      <Field
        name="new-password"
        validate={(value) =>
          String(value).length < 12 ? "Make it at least 12 characters long." : null
        }
      >
        <FieldLabel>New password</FieldLabel>
        <PasswordField
          autoComplete="new-password"
          passwordRules="minlength: 12;"
          onValueChange={() => setSaved(false)}
        />
        <FieldError />
        <FieldDescription>12 characters or more. Three or four words do well.</FieldDescription>
      </Field>
      <Button type="submit" className="self-start">
        Save
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {saved && "Your password is changed."}
      </p>
    </Form>
  );
}
