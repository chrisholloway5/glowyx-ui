"use client";

import { Button, CopyCheckIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

const address = "https://example.com/recipes/rye-bread";

export default function CopyCheckIconWithAWord() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() =>
          navigator.clipboard.writeText(address).then(
            () => setCopied(true),
            () => setCopied(false),
          )
        }
      >
        <CopyCheckIcon shape="link" on={copied} />
        {/* Both words lie in one cell, so the button is as wide as the longer one from the start. */}
        <span className="grid text-start *:col-start-1 *:row-start-1">
          <span className={copied ? "invisible" : ""}>Copy link</span>
          <span className={copied ? "" : "invisible"}>Link copied</span>
        </span>
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
