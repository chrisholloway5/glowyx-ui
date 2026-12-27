"use client";

import { Button, useScript } from "glowyx-ui";
import { useState } from "react";

// An address that isn't there, so that the script fails as it does behind an ad blocker.
const blocked = "/glowyx-blocked.js";

function PaymentField({ src }: { src: string }) {
  const status = useScript(src);

  if (status === "error") {
    return (
      <div className="rounded-xl border border-dashed p-4 text-center">
        <p className="font-medium">The payment field can’t be shown.</p>
        <p className="text-muted-foreground text-sm">
          An ad blocker may have stopped it. You can also pay by bank transfer.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-24 rounded-xl bg-muted" aria-busy={status === "loading"}>
      {status === "ready" && (
        <p role="status" className="p-4">
          The payment field is ready.
        </p>
      )}
    </div>
  );
}

export default function UseScriptBlocked() {
  // A failed script is tried again when its component mounts anew.
  const [tries, setTries] = useState(0);

  return (
    <div className="w-full max-w-sm space-y-3">
      <PaymentField key={tries} src={blocked} />
      <Button variant="outline" size="sm" onClick={() => setTries((count) => count + 1)}>
        Try again
      </Button>
    </div>
  );
}
