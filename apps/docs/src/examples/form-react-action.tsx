"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { useActionState } from "react";

interface Saved {
  email: string;
  errors: Record<string, string>;
}

/** Usually a server action, in a file of its own that starts with "use server". */
async function subscribe(_previous: Saved, data: FormData): Promise<Saved> {
  const email = String(data.get("email"));
  const taken = email === "ada@example.com";
  return { email, errors: taken ? { email: "This address is on the list already." } : {} };
}

export default function FormReactAction() {
  const [saved, action, pending] = useActionState(subscribe, { email: "", errors: {} });

  return (
    <Form aria-label="Newsletter" className="w-full max-w-sm" action={action} errors={saved.errors}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        {/* React resets the form after an action: this is the value it goes back to. */}
        <Input type="email" autoComplete="email" defaultValue={saved.email} required />
        <FieldError />
      </Field>
      <Button type="submit" loading={pending} className="self-start">
        Subscribe
      </Button>
    </Form>
  );
}
