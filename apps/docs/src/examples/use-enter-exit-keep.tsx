"use client";

import { Button, useEnterExit } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseEnterExitKeep() {
  const [message, setMessage] = useState<string | null>(null);
  // The last words stay while the box that holds them fades.
  const [shown, setShown] = useState(message);
  if (message !== null && message !== shown) setShown(message);

  const box = useRef<HTMLParagraphElement>(null);
  const { mounted, motionProps } = useEnterExit(message !== null, box);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setMessage("The link is in your clipboard.")}>
          Copy the link
        </Button>
        <Button variant="outline" onClick={() => setMessage("Sent to all six members.")}>
          Send
        </Button>
        <Button variant="ghost" onClick={() => setMessage(null)}>
          Clear
        </Button>
      </div>
      <div role="status" className="min-h-12 text-sm">
        {mounted && (
          <p
            ref={box}
            {...motionProps}
            className="rounded-md bg-muted px-3 py-2 transition-opacity duration-500 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
          >
            {shown}
          </p>
        )}
      </div>
    </div>
  );
}
