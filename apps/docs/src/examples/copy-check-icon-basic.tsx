"use client";

import { Button, CopyCheckIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

const command = "npm install glowyx-ui";

export default function CopyCheckIconBasic() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="relative flex max-w-full items-center gap-2 rounded-lg border border-border bg-muted py-1 ps-4 pe-1">
      <code className="min-w-0 wrap-anywhere font-mono text-sm">{command}</code>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy the command"
        onClick={() =>
          navigator.clipboard.writeText(command).then(
            () => setCopied(true),
            () => setCopied(false),
          )
        }
      >
        <CopyCheckIcon on={copied} className="data-on:text-success" />
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
