"use client";

import { Button, ErrorSummary, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { useState } from "react";

export default function ErrorSummaryBasic() {
  const [sent, setSent] = useState(false);

  return (
    <Form aria-label="Order" className="w-full max-w-sm" onFormSubmit={() => setSent(true)}>
      <ErrorSummary />
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input autoComplete="name" required />
        <FieldError>Enter your name.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an address like you@example.com.</FieldError>
      </Field>
      <Field name="street">
        <FieldLabel>Street and number</FieldLabel>
        <Input autoComplete="street-address" required />
        <FieldError>Enter where we should send it.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Send order
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent ? "Your order is on its way to us." : null}
      </p>
    </Form>
  );
}
