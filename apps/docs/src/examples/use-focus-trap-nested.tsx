"use client";

import { Button, Field, FieldLabel, Textarea, useFocusTrap, useHotkey } from "glowyx-ui";
import { useId, useRef, useState } from "react";

const saved = "Water the tomatoes in the morning, before the sun is on them.";

export default function UseFocusTrapNested() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(saved);

  return (
    <div className="relative isolate flex min-h-96 w-full max-w-md flex-col items-start gap-4 rounded-xl border border-border p-5">
      <p className="wrap-break-word inert:opacity-40">{note}</p>
      <Button variant="outline" className="inert:opacity-40" onClick={() => setOpen(true)}>
        Edit the note
      </Button>
      {open && (
        <Editor
          note={note}
          onClose={(next) => {
            setNote(next);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Editor({ note, onClose }: { note: string; onClose: (note: string) => void }) {
  const [text, setText] = useState(note);
  const [asking, setAsking] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const leave = () => (text === note ? onClose(note) : setAsking(true));

  useFocusTrap(panel);
  useHotkey("escape", leave, { target: panel });

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Edit the note"
      className="absolute inset-3 flex flex-col overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground shadow-lg focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <div className="flex flex-1 flex-col gap-4 inert:opacity-40">
        <Field>
          <FieldLabel>Note</FieldLabel>
          <Textarea rows={5} value={text} onValueChange={setText} />
        </Field>
        <div className="mt-auto flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={leave}>
            Cancel
          </Button>
          <Button onClick={() => onClose(text)}>Save</Button>
        </div>
      </div>
      {asking && <Question onStay={() => setAsking(false)} onDiscard={() => onClose(note)} />}
    </div>
  );
}

function Question({ onStay, onDiscard }: { onStay: () => void; onDiscard: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  const title = useId();

  // The newer trap counts. When it ends, the one around it holds the focus again.
  useFocusTrap(box, { initialFocus: stay });
  useHotkey("escape", onStay, { target: box });

  return (
    <div
      ref={box}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={title}
      className="absolute inset-x-4 top-1/4 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-xl focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <p id={title} className="font-semibold">
        Discard your changes?
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="destructive" onClick={onDiscard}>
          Discard
        </Button>
        <Button ref={stay} variant="outline" onClick={onStay}>
          Go on writing
        </Button>
      </div>
    </div>
  );
}
