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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Textarea,
  useBackToClose,
} from "glowyx-ui";
import { useState } from "react";

export default function UseBackToCloseAsk() {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState("The kettle arrived without its lid.");

  // Back, Escape and a press outside all come here. With text in it, the message stays open.
  const leave = () => (text.trim() ? setAsking(true) : setOpen(false));
  useBackToClose(open, leave);
  // The question is a layer of its own: Back takes it away, and the message is still there.
  useBackToClose(asking, () => setAsking(false));

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : leave())}>
      <DialogTrigger render={<Button variant="outline" />}>Write to the shop</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Write to the shop</DialogTitle>
          <DialogDescription>Press Back while there is text in the field.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Message</FieldLabel>
          <Textarea value={text} onChange={(event) => setText(event.target.value)} />
        </Field>
        <AlertDialog open={asking} onOpenChange={setAsking}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Throw your message away?</AlertDialogTitle>
              <AlertDialogDescription>It hasn't been sent yet.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>
                Keep writing
              </AlertDialogClose>
              <AlertDialogClose
                render={<Button variant="destructive" />}
                onClick={() => setOpen(false)}
              >
                Throw it away
              </AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
