"use client";

import { Field, FieldError, FieldLabel, Form, Input, SaveBar } from "glowyx-ui";
import { useRef } from "react";

export default function SaveBarInvalid() {
  const tries = useRef(0);

  /** Stands in for your request. It fails the first time. */
  async function save() {
    await new Promise((done) => setTimeout(done, 900));
    tries.current += 1;
    if (tries.current === 1) throw new Error("The server didn’t answer. Try again.");
  }

  return (
    <Form className="w-full max-w-md">
      <Field name="email">
        <FieldLabel>Email for invoices</FieldLabel>
        <Input type="email" required defaultValue="office@example.com" />
        <FieldError match="valueMissing">Enter an address.</FieldError>
        <FieldError match="typeMismatch">Enter an address such as name@example.com.</FieldError>
      </Field>
      <Field name="vat">
        <FieldLabel>VAT number</FieldLabel>
        <Input required defaultValue="CHE-123.456.788" />
        <FieldError match="valueMissing">Enter the number from your register.</FieldError>
      </Field>
      <SaveBar onSave={save} guard={false} />
    </Form>
  );
}
