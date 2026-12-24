"use client";

import { Button, InlineMessage, usePasskey } from "glowyx-ui";
import { Plus } from "lucide-react";
import { useState } from "react";

export default function UsePasskeyCreate() {
  const [keys, setKeys] = useState<string[]>([]);

  /** Stands in for your server. The passkeys it knows are left out, so that no device makes two. */
  async function getCreateOptions(): Promise<PublicKeyCredentialCreationOptionsJSON> {
    return {
      challenge: crypto.randomUUID().replaceAll("-", ""),
      rp: { name: "Example" },
      user: { id: "ZXhhbXBsZS1hZGE", name: "ada@example.com", displayName: "Ada" },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
      excludeCredentials: keys.map((id) => ({ type: "public-key", id })),
    };
  }

  const { support, create, forget, pending, failure } = usePasskey({
    getCreateOptions,
    onCredential: async ({ id }) => {
      // Your server checks the answer here, and keeps the public key.
      setKeys((last) => [...last, id]);
    },
  });
  const calm = failure?.kind === "canceled" || failure?.kind === "timeout";

  function remove(id: string) {
    setKeys((last) => last.filter((key) => key !== id));
    // Many browsers then take it out of their own list too.
    void forget(id);
  }

  return (
    <section aria-labelledby="passkeys" className="flex w-full max-w-sm flex-col gap-4">
      <div>
        <h3 id="passkeys" className="font-medium">
          Passkeys
        </h3>
        <p className="text-muted-foreground text-sm">
          Sign in with your fingerprint, your face or your device's PIN. This example makes a real
          passkey for this website.
        </p>
      </div>
      {keys.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {keys.map((id, index) => (
            <li key={id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              Passkey {index + 1}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove passkey ${index + 1}`}
                onClick={() => remove(id)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="outline"
        className="self-start"
        loading={pending}
        disabled={support === "none"}
        onClick={create}
      >
        <Plus aria-hidden="true" />
        Add a passkey
      </Button>
      <InlineMessage live="polite" tone={failure ? (calm ? "info" : "error") : "default"}>
        {failure?.message ?? (support === "none" && "This browser can't make passkeys.")}
      </InlineMessage>
    </section>
  );
}
