"use client";

import { Button, useClickOutside } from "glowyx-ui";
import { useId, useRef, useState } from "react";

export default function UseClickOutsideBasic() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  // The button is inside too. Otherwise a press on it would close the panel and open it again.
  useClickOutside(box, () => setOpen(false), { enabled: open });

  return (
    <div className="flex min-h-48 w-full items-start justify-center">
      <div ref={box} className="w-full max-w-xs">
        <Button
          variant="outline"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          Opening hours
        </Button>
        <div
          id={id}
          hidden={!open}
          className="mt-2 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm"
        >
          <p>Tuesday to Friday, 9:00 to 18:00.</p>
          <p className="mt-1">Saturday, 10:00 to 14:00.</p>
        </div>
      </div>
    </div>
  );
}
