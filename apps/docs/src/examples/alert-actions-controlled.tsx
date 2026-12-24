"use client";

import { AlertClose, AlertDescription, AlertTitle, Button, DismissibleAlert } from "glowyx-ui";
import { useState } from "react";

export default function AlertActionsControlled() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <DismissibleAlert open={open} onOpenChange={setOpen} variant="warning" className="w-full">
        <AlertTitle>Maintenance on Sunday</AlertTitle>
        <AlertDescription>Uploads are off from 02:00 to 04:00 UTC.</AlertDescription>
        <AlertClose />
      </DismissibleAlert>
      <Button variant="outline" disabled={open} focusableWhenDisabled onClick={() => setOpen(true)}>
        Show the notice again
      </Button>
    </div>
  );
}
