"use client";

import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from "glowyx-ui";

export function PublishButton({ saved }: { saved: boolean }) {
  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (open && !saved) details.cancel();
      }}
    >
      <DialogTrigger render={<Button />}>Publish</DialogTrigger>
      <DialogContent>
        <DialogTitle>Publish this page?</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}
