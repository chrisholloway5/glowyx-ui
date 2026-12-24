"use client";

import { Button, QrCode } from "glowyx-ui";
import { useState } from "react";

/** Your server makes the token, and keeps it for a minute or two. */
async function fetchToken(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return Math.random().toString(36).slice(2, 12);
}

export default function QrCodeLogin() {
  const [token, setToken] = useState("k3v9x2m7qa");
  const [expired, setExpired] = useState(true);

  async function refresh() {
    setToken(await fetchToken());
    setExpired(false);
  }

  return (
    <div className="flex max-w-xs flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 text-center text-card-foreground">
      <div className="grid gap-1">
        <h3 className="font-semibold">Sign in with your phone</h3>
        <p className="text-muted-foreground text-sm">
          Open the app on a phone that is signed in, and scan the code.
        </p>
      </div>
      <QrCode
        value={`https://example.com/sign-in?token=${token}`}
        label="Code to sign in"
        size={200}
        state={expired ? "expired" : "ready"}
        onRefresh={refresh}
      />
      <Button variant="ghost" size="sm" disabled={expired} onClick={() => setExpired(true)}>
        Let it expire
      </Button>
    </div>
  );
}
