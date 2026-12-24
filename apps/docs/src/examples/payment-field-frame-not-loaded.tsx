"use client";

import { Button, PaymentFieldFrame } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function PaymentFieldFrameNotLoaded() {
  const [state, setState] = useState<"loading" | "failed">("failed");

  // Stands in for your provider's script, which has a few seconds to say that it is ready.
  useEffect(() => {
    if (state === "failed") return;
    const timer = setTimeout(() => setState("failed"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <PaymentFieldFrame
      label="Card number"
      size="lg"
      loading={state === "loading"}
      notice={
        state === "failed" && (
          <>
            <span role="status">The card field didn't load.</span>
            <Button size="sm" variant="ghost" onClick={() => setState("loading")}>
              Try again
            </Button>
          </>
        )
      }
      className="w-full max-w-sm"
    >
      <div />
    </PaymentFieldFrame>
  );
}
