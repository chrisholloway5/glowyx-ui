"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input, PhoneInput } from "glowyx-ui";
import { useState } from "react";

export default function PhoneInputForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Call me back"
      className="w-full max-w-sm"
      onFormSubmit={({ phone }) => setSent(`The server gets phone=${phone}.`)}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required autoComplete="name" />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>
      <Field name="phone">
        <FieldLabel>Phone</FieldLabel>
        <PhoneInput required defaultValue="+12125550123" />
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Call me back
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
