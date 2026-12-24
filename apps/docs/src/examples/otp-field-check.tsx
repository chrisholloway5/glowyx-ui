"use client";

import { Field, FieldDescription, FieldError, FieldLabel, OTPField } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a request to your server. */
async function check(code: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return code === "123456";
}

export default function OTPFieldCheck() {
  const [state, setState] = useState<"typing" | "checking" | "wrong" | "right">("typing");

  return (
    <Field invalid={state === "wrong"}>
      <FieldLabel>Verification code</FieldLabel>
      <OTPField
        size="lg"
        // Read-only while it waits, so that the focus stays and the next key starts a new try.
        readOnly={state === "checking" || state === "right"}
        onValueChange={() => setState("typing")}
        onValueComplete={async (code) => {
          setState("checking");
          setState((await check(code)) ? "right" : "wrong");
        }}
      />
      <FieldError>That code isn't right. Type it again.</FieldError>
      <FieldDescription>Try 111111 first, then 123456.</FieldDescription>
      <p role="status" className="min-h-5 text-sm">
        {state === "checking" && "Checking the code"}
        {state === "right" && "Your phone number is verified."}
      </p>
    </Field>
  );
}
