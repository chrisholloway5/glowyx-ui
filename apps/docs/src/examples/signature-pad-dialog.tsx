"use client";

import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type Signature,
  SignaturePad,
} from "glowyx-ui";
import { useState } from "react";

export default function SignaturePadDialog() {
  const [open, setOpen] = useState(false);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [draft, setDraft] = useState<Signature | null>(null);
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      {signature && <SignaturePad readOnly size="sm" value={signature} />}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setDraft(null);
        }}
      >
        <DialogTrigger render={<Button variant="outline" />}>
          {signature ? "Sign again" : "Sign the receipt"}
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Sign for your parcel</DialogTitle>
            <DialogDescription>Turn your phone for more room.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <SignaturePad size="lg" value={draft} onValueChange={setDraft} />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button
              disabled={!draft}
              onClick={() => {
                setSignature(draft);
                setOpen(false);
              }}
            >
              Use this signature
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
