"use client";

import { Button, useTargetRect } from "glowyx-ui";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

export default function UseTargetRectNote() {
  const [open, setOpen] = useState(true);
  const { element, rect } = useTargetRect(open ? '[data-tour="export"]' : null);
  const id = useId();

  // The note is read with the button it is about.
  useEffect(() => {
    if (!element) return;
    element.setAttribute("aria-describedby", id);
    return () => element.removeAttribute("aria-describedby");
  }, [element, id]);

  return (
    <div className="flex min-h-40 w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button data-tour="export">Export</Button>
        <Button variant="outline" onClick={() => setOpen(!open)}>
          {open ? "Hide the note" : "Show the note"}
        </Button>
      </div>
      {rect &&
        createPortal(
          <p
            id={id}
            className="fixed z-10 w-64 max-w-[calc(100vw-1rem)] rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground text-sm shadow-md"
            // Under the button, and never past either edge of the window.
            style={{
              top: rect.bottom + 8,
              left: `clamp(8px, ${rect.left}px, calc(100vw - 16rem - 8px))`,
            }}
          >
            New: you can export to a spreadsheet, with one sheet for each month.
          </p>,
          document.body,
        )}
    </div>
  );
}
