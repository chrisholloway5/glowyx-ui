"use client";

import { AnimatedCircleCheckIcon, Button } from "glowyx-ui";
import { useState } from "react";

export default function AnimatedAlertsMessage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="flex min-h-64 w-full max-w-sm flex-col items-center justify-center gap-5 rounded-lg border border-border bg-card p-6 text-center text-card-foreground">
      {/* It is there before the message comes, so that a screen reader reads what comes into it. */}
      <div role="status" className="flex flex-col items-center gap-3">
        {sent ? (
          <>
            {/* Draws itself once, as the message appears. */}
            <AnimatedCircleCheckIcon
              size={56}
              trigger="view"
              className="text-success forced-colors:text-inherit"
            />
            <p className="font-medium">48 invitations are on their way</p>
          </>
        ) : (
          <p className="font-medium">Ready for 48 guests</p>
        )}
      </div>
      <Button variant={sent ? "outline" : "default"} onClick={() => setSent(!sent)}>
        {sent ? "Take them back" : "Send the invitations"}
      </Button>
    </div>
  );
}
