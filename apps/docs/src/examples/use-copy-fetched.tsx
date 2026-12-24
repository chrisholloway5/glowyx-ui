"use client";

import { Button, useCopy } from "glowyx-ui";

/** Stands in for your server, which makes a new link for each press. */
async function makeLink() {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return `https://example.com/invite/${Math.random().toString(36).slice(2, 8)}`;
}

export default function UseCopyFetched() {
  const { copy, status } = useCopy();

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {/* The function goes to copy as it is. After an await of your own, Safari would refuse. */}
      <Button
        loading={status === "copying"}
        onClick={(event) => copy(makeLink, { near: event.currentTarget })}
      >
        Copy an invitation link
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {status === "copied" && "Copied. The link works for one person."}
        {status === "failed" && "Could not copy the link. Please try again."}
      </p>
    </div>
  );
}
