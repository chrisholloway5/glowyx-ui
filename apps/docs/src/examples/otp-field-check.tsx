"use client";

import { Button, Field, FieldDescription, FieldError, FieldLabel, Form, OTPField } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a request to your server. */
async function check(code: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return code === "123456";
}

export default function OTPFieldCheck() {
  const [state, setState] = useState<"typing" | "checking" | "wrong" | "right">("typing");

  return (
    <Form<{ code: string }>
      aria-label="Verify your phone"
      onFormSubmit={async ({ code }) => {
        setState("checking");
        setState((await check(code)) ? "right" : "wrong");
      }}
    >
      <Field name="code" invalid={state === "wrong"}>
        <FieldLabel>Verification code</FieldLabel>
        <OTPField
          size="lg"
          required
          autoSubmit
          // Read-only while it waits, so that the focus stays and the next key starts a new try.
          readOnly={state === "checking" || state === "right"}
          onValueChange={() => setState("typing")}
        />
        <FieldError>That code isn't right. Type it again.</FieldError>
        <FieldDescription>Try 111111 first, then 123456.</FieldDescription>
      </Field>
      {/* For somebody who corrects one digit in the middle, which doesn't send the form. */}
      <Button type="submit" className="self-start" loading={state === "checking"}>
        Verify
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {state === "right" && "Your phone number is verified."}
      </p>
    </Form>
  );
}
