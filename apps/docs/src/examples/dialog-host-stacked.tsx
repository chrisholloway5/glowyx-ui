"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogHost,
  DialogTitle,
  Field,
  FieldLabel,
  type HostedDialogProps,
  openDialog,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

const askToDiscard = () =>
  openDialog<boolean>(
    ({ close, ...dialog }) => (
      <AlertDialog {...dialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this note?</AlertDialogTitle>
            <AlertDialogDescription>What you wrote isn't saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>Keep writing</AlertDialogClose>
            <Button variant="destructive" onClick={() => close(true)}>
              Discard
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    // Pressing Escape twice in a row asks once.
    { id: "discard-note" },
  );

function WriteNote({ close, ...dialog }: HostedDialogProps<string>) {
  const [note, setNote] = useState("");

  // Escape, the close button and Cancel all come by here.
  async function leave() {
    if (note === "" || (await askToDiscard())) close();
  }

  return (
    <Dialog {...dialog} onOpenChange={(open) => !open && void leave()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New note</DialogTitle>
        </DialogHeader>
        <Field>
          <FieldLabel>Note</FieldLabel>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={leave}>
            Cancel
          </Button>
          <Button onClick={() => close(note)}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DialogHostStacked() {
  const [note, setNote] = useState<string>();
  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        variant="outline"
        onClick={async () =>
          setNote(await openDialog<string>((dialog) => <WriteNote {...dialog} />))
        }
      >
        Write a note
      </Button>
      <output className="wrap-anywhere text-muted-foreground text-sm">
        {note ? `Saved: ${note}` : "No note yet."}
      </output>
      <DialogHost />
    </div>
  );
}
