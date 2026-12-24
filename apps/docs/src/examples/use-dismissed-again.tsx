"use client";

import { Button, useDismissed } from "glowyx-ui";
import { useRef } from "react";

export default function UseDismissedAgain() {
  const help = useRef<HTMLButtonElement>(null);
  const { dismissed, known, dismiss, restore } = useDismissed("example-tips", { version: 1 });
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      {known && !dismissed ? (
        <section
          aria-label="Tips"
          className="w-full rounded-lg border border-border bg-muted p-4 text-sm"
        >
          <p>Press the space bar to start and stop the timer.</p>
          <Button
            variant="link"
            size="sm"
            className="px-0"
            onClick={() => {
              dismiss();
              // The button that had the focus is gone.
              help.current?.focus();
            }}
          >
            Hide tips
          </Button>
        </section>
      ) : null}
      <Button
        ref={help}
        variant="outline"
        focusableWhenDisabled
        disabled={!dismissed}
        onClick={restore}
      >
        Show the tips again
      </Button>
    </div>
  );
}
