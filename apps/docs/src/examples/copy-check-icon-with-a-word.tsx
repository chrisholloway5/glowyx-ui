"use client";

import { Button, CopyCheckIcon, useCopy } from "glowyx-ui";

const address = "https://example.com/recipes/rye-bread";

export default function CopyCheckIconWithAWord() {
  // Takes itself back after a moment, and copies on a page without https too.
  const { copy, copied } = useCopy();

  return (
    <div className="relative">
      <Button variant="outline" onClick={() => copy(address)}>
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
