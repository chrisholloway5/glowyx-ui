"use client";

import { Button, CopyCheckIcon, useCopy } from "glowyx-ui";

const command = "npm install glowyx-ui";

export default function UseCopyBasic() {
  const { copy, status, copied } = useCopy();

  return (
    <div className="relative flex max-w-full items-center gap-2 rounded-lg border border-border bg-muted py-1 ps-4 pe-1">
      <code className="wrap-anywhere min-w-0 font-mono text-sm">{command}</code>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy the command"
        onClick={(event) => copy(command, { near: event.currentTarget })}
      >
        <CopyCheckIcon on={copied} className="data-on:text-success" />
      </Button>
      <span role="status" className="sr-only">
        {status === "copied" && "Copied"}
        {status === "failed" && "Could not copy"}
      </span>
    </div>
  );
}
