"use client";

import { Button, CopyCheckIcon, useCopy } from "glowyx-ui";

const command = "npm install glowyx-ui";

export default function CopyCheckIconBasic() {
  // Takes itself back after a moment, and copies on a page without https too.
  const { copy, copied } = useCopy();

  return (
    <div className="relative flex max-w-full items-center gap-2 rounded-lg border border-border bg-muted py-1 ps-4 pe-1">
      <code className="min-w-0 wrap-anywhere font-mono text-sm">{command}</code>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy the command"
        onClick={() => copy(command)}
      >
        <CopyCheckIcon on={copied} className="data-on:text-success" />
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
