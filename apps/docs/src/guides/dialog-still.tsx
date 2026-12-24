"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  Input,
} from "glowyx-ui";
import { useState } from "react";

/**
 * The dialog of snippets/first-dialog.tsx as it looks when it is open, in the theme of the page. It is a
 * picture: nothing in it can be reached or read out, and it stays inside its box.
 */
export function DialogStill() {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  return (
    <div
      inert
      aria-hidden="true"
      // Keeps what is `fixed` in here. Not a class: without its stylesheet the dialog would cover the page.
      style={{ transform: "translateZ(0)" }}
      className="@container relative isolate h-96 overflow-hidden rounded-lg border border-border bg-[radial-gradient(28rem_14rem_at_50%_55%,color-mix(in_oklab,var(--glow-1)_38%,transparent),transparent)] [&_[data-slot=dialog-backdrop]]:hidden"
    >
      <div ref={setStage} className="absolute inset-0" />
      {stage ? (
        <Dialog open modal={false}>
          <DialogContent
            container={stage}
            initialFocus={false}
            finalFocus={false}
            // With large text on a phone its words need the room of its margins and its close button.
            className="max-w-sm @max-[14rem]:p-3 @max-[14rem]:[&_[data-slot=dialog-close]]:hidden"
          >
            <DialogHeader className="@max-[14rem]:pe-0">
              <DialogTitle render={<p />}>Edit profile</DialogTitle>
              <DialogDescription>Your team sees this name.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input defaultValue="Ines Sousa" />
            </Field>
            <DialogFooter>
              <Button>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
