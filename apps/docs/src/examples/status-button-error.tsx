"use client";

import { InlineMessage, StatusButton } from "glowyx-ui";
import { useRef, useState } from "react";

export default function StatusButtonError() {
  const tries = useRef(0);
  const [reason, setReason] = useState<string | null>(null);

  // Stands for a request that arrives at the second try.
  async function send() {
    setReason(null);
    await new Promise((resolve) => setTimeout(resolve, 900));
    tries.current += 1;
    if (tries.current % 2) throw new Error("There is no connection. Your message is still here.");
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-2">
      <StatusButton
        variant="outline"
        action={send}
        onError={(error) => setReason(error instanceof Error ? error.message : "It didn't work.")}
        pendingLabel="Sending"
        successLabel="Sent"
        errorLabel="Send again"
        // The reason is on the page, so it is what a screen reader should hear.
        errorMessage={`Not sent. ${reason ?? ""}`}
      >
        Send message
      </StatusButton>
      {/* Its line is kept free, so that nothing moves when there is a reason. */}
      <div className="min-h-5">
        <InlineMessage tone="error">{reason}</InlineMessage>
      </div>
    </div>
  );
}
