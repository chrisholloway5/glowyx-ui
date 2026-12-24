"use client";

import {
  Button,
  ErrorSummary,
  type ErrorSummaryError,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";
import { useState } from "react";

/** Stands in for a request to your server. */
async function join(values: { email: string }): Promise<ErrorSummaryError[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return [
    { message: "This invitation has expired. Ask for a new one." },
    { name: "email", message: `The invitation wasn't sent to ${values.email}.` },
  ];
}

export default function ErrorSummaryServer() {
  const [errors, setErrors] = useState<ErrorSummaryError[]>([]);
  const [loading, setLoading] = useState(false);

  // Form shows a message beside the field with its name. The summary has the others as well.
  const byName = Object.fromEntries(
    errors.flatMap(({ name, message }) => (name ? [[name, message]] : [])),
  );

  return (
    <Form<{ email: string }>
      aria-label="Join the team"
      className="w-full max-w-sm"
      errors={byName}
      onFormSubmit={async (values) => {
        setLoading(true);
        setErrors(await join(values));
        setLoading(false);
      }}
    >
      <ErrorSummary errors={errors} />
      <Field name="email" validate={(value) => (value ? null : "Enter your email address.")}>
        <FieldLabel>Email</FieldLabel>
        <Input
          type="email"
          autoComplete="email"
          defaultValue="ana@example.com"
          aria-required
          readOnly={loading}
        />
        <FieldError />
      </Field>
      <Button type="submit" loading={loading} className="self-start">
        Join the team
      </Button>
    </Form>
  );
}
