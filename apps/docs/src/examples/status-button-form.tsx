"use client";

import {
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  StatusButton,
  type StatusButtonStatus,
} from "glowyx-ui";
import { useState } from "react";

/** Stands for your request. */
const subscribe = () => new Promise((resolve) => setTimeout(resolve, 1200));

export default function StatusButtonForm() {
  const [status, setStatus] = useState<StatusButtonStatus>("idle");

  return (
    <Form
      aria-label="Newsletter"
      className="w-full max-w-sm"
      onFormSubmit={async () => {
        setStatus("pending");
        try {
          await subscribe();
          setStatus("success");
        } catch {
          setStatus("error");
        }
      }}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" placeholder="name@example.com" required />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an address like name@example.com.</FieldError>
      </Field>
      <StatusButton
        type="submit"
        status={status}
        pendingLabel="Subscribing"
        successLabel="Subscribed"
        errorLabel="Try again"
        className="self-start"
      >
        Subscribe
      </StatusButton>
    </Form>
  );
}
