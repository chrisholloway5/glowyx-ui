"use client";

import { Button, Field, FieldLabel, Textarea, useDebouncedCallback } from "glowyx-ui";
import { useState } from "react";

function NotePanel({ note, onSave }: { note: string; onSave: (note: string) => void }) {
  const [text, setText] = useState(note);
  const save = useDebouncedCallback(onSave, 2000, { onUnmount: "flush" });

  return (
    <Field className="w-full">
      <FieldLabel>Note for the next shift</FieldLabel>
      <Textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          save(event.target.value);
        }}
      />
    </Field>
  );
}

export default function UseDebouncedCallbackFlush() {
  const [open, setOpen] = useState(true);
  const [note, setNote] = useState("The back door sticks.");

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Close the note" : "Open the note"}
      </Button>
      {open && <NotePanel note={note} onSave={setNote} />}
      <p className="wrap-anywhere text-muted-foreground text-sm">Saved: {note || "nothing"}</p>
    </div>
  );
}
