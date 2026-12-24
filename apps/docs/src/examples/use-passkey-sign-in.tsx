"use client";

import { Button, Field, FieldLabel, InlineMessage, Input, usePasskey } from "glowyx-ui";
import { KeyRound } from "lucide-react";
import { useState } from "react";

/** Stands in for your server, which makes the challenge and remembers it. */
async function getSignInOptions(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return { challenge: crypto.randomUUID().replaceAll("-", ""), userVerification: "preferred" };
}

export default function UsePasskeySignIn() {
  const [signedIn, setSignedIn] = useState(false);
  const { support, signIn, pending, failure } = usePasskey({
    getSignInOptions,
    suggest: true,
    onCredential: async () => {
      // Your server checks the answer here. This example takes any passkey.
      setSignedIn(true);
    },
  });
  // Closing the window is no error, so it doesn't look like one.
  const calm = failure?.kind === "canceled" || failure?.kind === "timeout";

  return (
    <form className="flex w-full max-w-xs flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="username webauthn" />
      </Field>
      <Button type="submit">Continue</Button>
      {support !== "none" && (
        // The room is kept until the browser has answered, so that nothing jumps.
        <Button
          type="button"
          variant="outline"
          loading={pending}
          className={support === "unknown" ? "invisible" : undefined}
          onClick={signIn}
        >
          <KeyRound aria-hidden="true" />
          Use a passkey
        </Button>
      )}
      {support === "none" && (
        <p className="text-muted-foreground text-sm">This browser has no passkeys to offer.</p>
      )}
      <InlineMessage live="polite" tone={failure ? (calm ? "info" : "error") : "default"}>
        {failure?.message ?? (signedIn && "The passkey has answered. You are signed in.")}
      </InlineMessage>
    </form>
  );
}
