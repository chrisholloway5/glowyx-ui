"use client";

import { Button, EmailField, Field, FieldError, FieldLabel, Form } from "glowyx-ui";
import { useState } from "react";

// Stands in for your server.
const signUp = async (email: string) => {
  await new Promise((done) => setTimeout(done, 600));
  return email === "ada@example.com" ? `There already is an account for ${email}.` : null;
};

export default function EmailFieldForm() {
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  return (
    <Form
      aria-label="Sign up"
      className="w-full max-w-sm"
      errors={errors}
      onFormSubmit={async ({ email }) => {
        setSentTo("");
        setSending(true);
        const error = await signUp(String(email));
        setSending(false);
        setErrors(error ? { email: error } : {});
        if (!error) setSentTo(String(email));
      }}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <EmailField required defaultValue="ada@example.com" />
        <FieldError />
      </Field>
      <Button type="submit" loading={sending} className="self-start">
        Create account
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sentTo && `We have sent a link to ${sentTo}.`}
      </p>
    </Form>
  );
}
