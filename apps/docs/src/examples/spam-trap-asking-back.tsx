"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  readSpamTrap,
  SpamTrap,
} from "glowyx-ui";
import { useActionState } from "react";

/** Both sides need the name, so it stands in one place. */
const trapName = "best_time_2";

interface Answer {
  email: string;
  message?: string;
  /** Set when a person has to say that they are one. */
  ask?: boolean;
}

/** Usually a server action, in a file of its own that starts with "use server". */
async function subscribe(_previous: Answer, data: FormData): Promise<Answer> {
  const email = String(data.get("email"));
  const { verdict } = readSpamTrap(data, { name: trapName });
  if (verdict === "suspect" && !data.get("person")) return { email, ask: true };
  return { email, message: `We have written to ${email}. Open the link in it to confirm.` };
}

export default function SpamTrapAskingBack() {
  const [answer, action, pending] = useActionState(subscribe, { email: "" });

  return (
    <Form aria-label="Newsletter" className="w-full max-w-sm" action={action}>
      <SpamTrap name={trapName} />
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" defaultValue={answer.email} required />
        <FieldError>Enter an address like you@example.com.</FieldError>
      </Field>
      {answer.ask && (
        <Field name="person">
          <FieldLabel>
            <Checkbox required /> I am a person
          </FieldLabel>
          <FieldError>Tick this box to go on.</FieldError>
        </Field>
      )}
      <Button type="submit" loading={pending} className="self-start">
        Subscribe
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {answer.ask ? "Are you a person? Tick the box and send it again." : answer.message}
      </p>
    </Form>
  );
}
