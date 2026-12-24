"use client";

import { Button } from "glowyx-ui";
import { Check, Copy } from "lucide-react";
import { type MouseEvent, useEffect, useRef, useState } from "react";

const messages = {
  idle: "",
  copied: "Copied",
  failed: "Couldn't copy. Select the code and copy it instead.",
};

/**
 * Copies the code it stands beside to the clipboard and says whether it worked, for screen readers
 * too. It takes the code from the page, which would hold it twice otherwise.
 */
export function CopyButton() {
  const [status, setStatus] = useState<keyof typeof messages>("idle");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy({ currentTarget }: MouseEvent<HTMLElement>) {
    const code = currentTarget.parentElement?.querySelector("pre")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Copy"
        data-needs-script=""
        onClick={copy}
        className="absolute end-1.5 top-1.5 size-8 bg-muted text-muted-foreground hover:bg-background hover:text-foreground"
      >
        {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
      <span role="status" className="sr-only">
        {messages[status]}
      </span>
    </>
  );
}
