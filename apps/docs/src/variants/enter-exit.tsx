"use client";

import { Button, EnterExit } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type enterExit from "../content/items/enter-exit.ts";

/** Slower than usual, so that people can compare them. */
export default function EnterExitVariant({ variant }: CombinationOf<typeof enterExit>) {
  const [show, setShow] = useState(true);
  return (
    <div className="flex min-h-24 w-40 flex-col items-center gap-3">
      <Button size="sm" variant="outline" onClick={() => setShow(!show)}>
        {show ? "Let it go" : "Bring it back"}
      </Button>
      <EnterExit
        show={show}
        variant={variant}
        duration={0.5}
        className="rounded-md bg-muted px-4 py-2 text-sm"
      >
        Your table is ready
      </EnterExit>
    </div>
  );
}
