"use client";

import {
  Button,
  Callout,
  Field,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  useFormSubmit,
} from "glowyx-ui";

interface Credentials {
  email: string;
  password: string;
}

/** Stands in for your server. The password "open sesame" is right. */
async function signIn({ email, password }: Credentials): Promise<FormResult> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (!email.includes("@")) {
    return { ok: false, errors: { email: "Enter an address, like ada@example.com." } };
  }
  if (password !== "open sesame") {
    return { ok: false, message: "The address or the password is wrong." };
  }
  return { ok: true };
}

export default function UseFormSubmitSignIn() {
  // In your app, pass holdOnSuccess too and go to the next page in onDone.
  const { submit, pending, errors, message, done } = useFormSubmit(signIn);

  return (
    <Form className="w-full max-w-sm" errors={errors} onFormSubmit={submit}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input autoComplete="username" defaultValue="ada@example.com" />
        <FieldError />
      </Field>
      <Field name="password">
        <FieldLabel>Password</FieldLabel>
        <Input type="password" autoComplete="current-password" />
        <FieldError />
      </Field>
      {/* In the page from the start, so that a screen reader hears what comes into it. */}
      <div role="alert" className="empty:-mt-6">
        {message && <Callout tone="error">{message}</Callout>}
      </div>
      <Button type="submit" loading={pending} className="self-start">
        Sign in
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {done && "You are signed in."}
      </p>
    </Form>
  );
}
