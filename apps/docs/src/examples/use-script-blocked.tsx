"use client";

import { Button, useScript } from "glowyx-ui";
import { useState } from "react";

// An address that isn't there, so that the script fails as it does behind an ad blocker.
const blocked = "/glowyx-blocked.js";

function PaymentField({ src }: { src: string | null }) {
  const status = useScript(src);

  return (
    <div
      role="status"
      aria-busy={status === "loading"}
      className="min-h-24 rounded-xl bg-muted p-4 text-sm forced-colors:border"
    >
      {status === "idle" && "The payment field loads when you choose to pay by card."}
      {status === "loading" && "Loading the payment field"}
      {status === "ready" && "The payment field is ready."}
      {status === "error" && (
        <>
          <p className="font-medium">The payment field can’t be shown.</p>
          <p className="text-muted-foreground">
            An ad blocker may have stopped it. You can also pay by bank transfer.
          </p>
        </>
      )}
    </div>
  );
}

export default function UseScriptBlocked() {
  const [tries, setTries] = useState(0);

  return (
    <div className="w-full max-w-sm space-y-3">
      {/* A failed script is tried again when its component mounts anew. */}
      <PaymentField key={tries} src={tries === 0 ? null : blocked} />
      <Button variant="outline" size="sm" onClick={() => setTries((count) => count + 1)}>
        {tries === 0 ? "Pay by card" : "Try again"}
      </Button>
    </div>
  );
}
