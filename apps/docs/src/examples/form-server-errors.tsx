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

  return (
    <Form<{ username: string }>
      aria-label="Register"
      className="w-full max-w-sm"
      errors={errors}
      onFormSubmit={async (values) => {
        setLoading(true);
        setErrors(await register(values));
        setLoading(false);
      }}
    >
      <Field name="username">
        <FieldLabel>Username</FieldLabel>
        <Input autoComplete="username" defaultValue="ada" required />
        <FieldError />
      </Field>
      <Button type="submit" loading={loading} className="self-start">
        Register
      </Button>
    </Form>
  );
}
