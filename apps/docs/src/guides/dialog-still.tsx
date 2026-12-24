"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "glowyx-ui";
import { useState } from "react";

/**
 * The dialog of snippets/first-dialog.tsx as it looks when it is open, in the theme of the page. It is a
 * picture: nothing in it can be reached or read out, and it stays inside its box.
 */
export function DialogStill() {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  return (
    // The transform keeps what is `fixed` in here.
    <div
      inert
      aria-hidden="true"
      className="relative isolate h-80 transform-gpu overflow-hidden rounded-lg border border-border bg-[radial-gradient(28rem_14rem_at_50%_55%,color-mix(in_oklab,var(--glow-1)_38%,transparent),transparent)] [&_[data-slot=dialog-backdrop]]:hidden"
    >
      <div ref={setStage} className="absolute inset-0" />
      {stage ? (
        <Dialog open modal={false}>
          <DialogContent
            container={stage}
            initialFocus={false}
            finalFocus={false}
            className="max-w-sm"
          >
            <DialogHeader>
              <DialogTitle render={<p />}>Edit profile</DialogTitle>
              <DialogDescription>Change your name.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
