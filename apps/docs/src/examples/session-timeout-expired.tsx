"use client";

import {
  Button,
  Field,
  FieldLabel,
  Form,
  Input,
  PasswordField,
  SessionTimeout,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

const hour = 60 * 60 * 1000;

export default function SessionTimeoutExpired() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Reason for the refund</FieldLabel>
        <Textarea rows={3} defaultValue="The parcel arrived with a broken lid, and the customer" />
      </Field>
      <Button variant="outline" onClick={() => setExpiresAt(Date.now())}>
        End the session now
      </Button>
      <SessionTimeout
        expiresAt={expiresAt}
        channel="session-timeout-expired"
        expired={(renew) => (
          <Form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              // Ask your server first. What was typed on the page is still there.
              renew(Date.now() + hour);
            }}
          >
            <p className="text-muted-foreground text-sm">
              What you were writing is still here. Sign in to go on.
            </p>
            <Field name="email">
              <FieldLabel>Email</FieldLabel>
              <Input type="email" defaultValue="mira@example.com" readOnly />
            </Field>
            <Field name="password">
              <FieldLabel>Password</FieldLabel>
              <PasswordField required autoComplete="current-password" />
            </Field>
            <Button type="submit">Sign in</Button>
          </Form>
        )}
      />
    </div>
  );
}
