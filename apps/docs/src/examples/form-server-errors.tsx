"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a request to your server. */
async function register(values: { username: string }): Promise<Record<string, string>> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return values.username === "ada" ? { username: "This username is taken." } : {};
}

export default function FormServerErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [welcome, setWelcome] = useState("");

  return (
    <Form<{ username: string }>
      aria-label="Register"
      className="w-full max-w-sm"
      errors={errors}
      onFormSubmit={async (values) => {
        setLoading(true);
        const wrong = await register(values);
        setErrors(wrong);
        setLoading(false);
        setWelcome(wrong.username ? "" : `Welcome, ${values.username}.`);
      }}
    >
      {/* validate instead of required and a FieldError with match: one FieldError shows both messages. */}
      <Field name="username" validate={(value) => (value ? null : "Choose a username.")}>
        <FieldLabel>Username</FieldLabel>
        {/* Read-only while it waits, so that the reply is about what the field holds. */}
        <Input autoComplete="username" defaultValue="ada" aria-required readOnly={loading} />
        <FieldError />
      </Field>
      <Button type="submit" loading={loading} className="self-start">
        Register
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {welcome}
      </p>
    </Form>
  );
}
