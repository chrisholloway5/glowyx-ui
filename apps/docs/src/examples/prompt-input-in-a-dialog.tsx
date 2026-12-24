"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { useState } from "react";

export default function PromptInputInADialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>Change this text</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change this text</DialogTitle>
          <DialogDescription>Say what should be different. You can undo it.</DialogDescription>
        </DialogHeader>
        <PromptInput size="sm" label="Change this text" onSubmit={() => setOpen(false)}>
          <PromptInputTextarea label="What to change" placeholder="Shorter, and less formal" />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </DialogContent>
    </Dialog>
  );
}
