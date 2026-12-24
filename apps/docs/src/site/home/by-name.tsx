"use client";

import { Button } from "glowyx-ui";
import { openSearch } from "../search/open";

/** Beside "Find it by eye": for whoever knows what it is called. */
export function ByName() {
  return (
    <Button
      variant="link"
      data-needs-script=""
      aria-haspopup="dialog"
      className="h-auto p-0 text-base text-foreground underline"
      onClick={() => openSearch()}
    >
      or find it by name
    </Button>
  );
}
