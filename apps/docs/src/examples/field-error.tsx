"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";

export default function FieldErrorExample() {
  return (
    <Form aria-label="Receipts" className="w-full max-w-sm" onFormSubmit={() => {}}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an address like you@example.com.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send receipts here
      </Button>
    </Form>
  );
}
