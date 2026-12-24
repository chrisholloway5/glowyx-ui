"use client";

import { AnchoredToaster, Button, useAnchoredToast } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a clipboard that the browser keeps from the page. */
async function copyCode(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  throw new Error("Not allowed");
}

export default function AnchoredToastFailed() {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>();
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    try {
      await copyCode();
      show("Copied", { tone: "success" });
    } catch {
      show("Not copied", { tone: "error" });
      // What to do now needs more than a word, and time to read it.
      setFailed(true);
    }
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <div className="flex items-center justify-between gap-4 rounded-md border border-border py-2 ps-4 pe-2">
        <code className="font-mono text-sm">SPRING-4821</code>
        <Button ref={anchorRef} size="sm" variant="secondary" onClick={handleClick}>
          Copy code
        </Button>
      </div>
      <p className="min-h-10 text-muted-foreground text-sm">
        {failed
          ? "Your browser didn't let us copy. Select the code and copy it yourself."
          : "Enter the code when you pay."}
      </p>
      <AnchoredToaster />
    </div>
  );
}
