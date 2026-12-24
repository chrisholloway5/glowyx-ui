"use client";

import { Button, InlineMessage, usePasskey } from "glowyx-ui";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";

export default function UsePasskeyCreate() {
  const [keys, setKeys] = useState<{ id: string; name: string }[]>([]);
  const [done, setDone] = useState("");
  const made = useRef(0);
  const add = useRef<HTMLButtonElement>(null);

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
      excludeCredentials: keys.map(({ id }) => ({ type: "public-key", id })),
    };
  }

  const { support, create, forget, pending, failure } = usePasskey({
    getCreateOptions,
    onCredential: async ({ id }) => {
      // Your server checks the answer here, and keeps the public key.
      made.current += 1;
      const name = `Passkey ${made.current}`;
      setKeys((last) => [...last, { id, name }]);
      setDone(`${name} was added.`);
    },
  });
  const calm = failure?.kind === "canceled" || failure?.kind === "timeout";

  function remove(id: string, name: string) {
    setKeys((last) => last.filter((key) => key.id !== id));
    setDone(`${name} was removed.`);
    // The button that was pressed goes with its row.
    add.current?.focus();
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
        <ul className="divide-y divide-border rounded-lg border border-border">
          {keys.map(({ id, name }) => (
            <li key={id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              {name}
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove ${name}`}
                onClick={() => remove(id, name)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button
        ref={add}
        variant="outline"
        className="self-start"
        loading={pending}
        disabled={support === "none"}
        onClick={() => {
          setDone("");
          create();
        }}
      >
        <Plus aria-hidden="true" />
        Add a passkey
      </Button>
      <InlineMessage live="polite" tone={done ? "success" : failure && !calm ? "error" : "info"}>
        {done || failure?.message || (support === "none" && "This browser can't make passkeys.")}
      </InlineMessage>
    </section>
  );
}
