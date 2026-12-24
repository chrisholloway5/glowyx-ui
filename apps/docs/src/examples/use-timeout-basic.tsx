"use client";

import { Button, useTimeout } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseTimeoutBasic() {
  const [archived, setArchived] = useState(false);
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const archive = useRef<HTMLButtonElement>(null);
  // While somebody points at the note or is in it, the time stands still. Then it begins anew.
  useTimeout(() => setArchived(false), archived && !pointed && !focused ? 5000 : null);

  function undo() {
    setArchived(false);
    setPointed(false);
    setFocused(false);
    archive.current?.focus();
  }

  return (
    <div className="flex min-h-28 w-full max-w-sm flex-col items-start gap-4">
      <Button ref={archive} variant="outline" onClick={() => setArchived(true)}>
        Archive the message
      </Button>
      <div role="status" className="w-full">
        {archived && (
          // biome-ignore lint/a11y/noStaticElementInteractions: it only notices who is there.
          <div
            onPointerEnter={() => setPointed(true)}
            onPointerLeave={() => setPointed(false)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card py-2 ps-4 pe-2 text-card-foreground text-sm"
          >
            Message archived
            <Button variant="ghost" size="sm" onClick={undo}>
              Undo
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
