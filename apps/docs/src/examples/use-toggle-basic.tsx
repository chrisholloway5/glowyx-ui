"use client";

import { Button, useToggle } from "glowyx-ui";
import { useId } from "react";

export default function UseToggleBasic() {
  const [open, toggle] = useToggle(false);
  const details = useId();
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <p className="text-sm">Two nights in Lisbon, 14 to 16 May.</p>
      <Button
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-controls={details}
        onClick={toggle}
      >
        {open ? "Hide the details" : "Show the details"}
      </Button>
      <p id={details} hidden={!open} className="text-muted-foreground text-sm">
        A room for two on the third floor, with breakfast. Check in from three in the afternoon.
      </p>
    </div>
  );
}
