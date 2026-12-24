"use client";

import { Field, FieldError, FieldLabel, Form, Input, PayButton, type PayStatus } from "glowyx-ui";
import { useState } from "react";

export default function PayButtonInAForm() {
  const [status, setStatus] = useState<PayStatus>("idle");

  // Runs only when every field is right. The order and the payment go out together.
  async function placeOrder() {
    setStatus("pending");
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setStatus("paid");
  }

  return (
    <Form className="w-full max-w-sm" onFormSubmit={placeOrder}>
      <Field name="email">
        <FieldLabel>Email for the receipt</FieldLabel>
        <Input type="email" required autoComplete="email" />
        <FieldError />
      </Field>
      <PayButton action="order" amount="64.90" currency="EUR" locale="en-IE" status={status} />
    </Form>
  );
}
