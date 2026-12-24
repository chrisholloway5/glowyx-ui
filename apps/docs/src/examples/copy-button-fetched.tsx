"use client";

import { CopyButton } from "glowyx-ui";
import { useState } from "react";

/** Stands in for your server, which makes a new link for each press. */
async function makeLink() {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return `https://example.com/invite/${Math.random().toString(36).slice(2, 8)}`;
}

export default function CopyButtonFetched() {
  const [link, setLink] = useState<string>();
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <CopyButton
        value={makeLink}
        label="Copy an invitation"
        copiedLabel="Invitation copied"
        errorLabel="No link was made"
        shape="link"
        showLabel
        variant="secondary"
        onCopied={setLink}
      />
      <p className="wrap-anywhere min-h-5 text-muted-foreground text-sm">
        {link ?? "Each press makes a link for one person."}
      </p>
    </div>
  );
}
