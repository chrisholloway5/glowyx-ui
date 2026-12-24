"use client";

import { AutoHeight, Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";

export default function AutoHeightFormErrors() {
  return (
    <Form aria-label="Sign up" className="w-full max-w-sm">
      <AutoHeight>
        <div className="flex flex-col gap-4">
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
        </div>
      </AutoHeight>
      <Button type="submit" className="self-start">
        Sign up
      </Button>
    </Form>
  );
}
