"use client";

import {
  Button,
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  Field,
  FieldLabel,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function ConfirmPopoverSkip() {
  const [isOpen, setIsOpen] = useState(true);
  const [note, setNote] = useState("");

  if (!isOpen) {
    return (
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        Write a note
      </Button>
    );
  }
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Field>
        <FieldLabel>Note</FieldLabel>
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. Call back on Monday"
        />
      </Field>
      <div className="flex justify-end">
        <ConfirmPopover
          // Nothing was written, so there is nothing to lose.
          skip={note.trim() === ""}
          onConfirm={() => {
            setNote("");
            setIsOpen(false);
          }}
        >
          <ConfirmPopoverTrigger render={<Button variant="outline" />}>Close</ConfirmPopoverTrigger>
          <ConfirmPopoverContent
            align="end"
            title="Throw this note away?"
            action="Throw away"
            cancel="Go on writing"
            variant="destructive"
          />
        </ConfirmPopover>
      </div>
    </div>
  );
}
