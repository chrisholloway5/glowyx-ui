"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  useBackToClose,
} from "glowyx-ui";
import { useState } from "react";

export default function UseBackToCloseBasic() {
  const [open, setOpen] = useState(false);
  useBackToClose(open, () => setOpen(false));

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <p className="text-muted-foreground text-sm">
        Open the size guide, then press Back in your browser, or swipe back on a phone. The guide
        closes, and you are still here.
      </p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" />}>Size guide</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Size guide</DialogTitle>
            <DialogDescription>
              Measure around the widest part of your foot, in the evening. Between two sizes, take
              the larger one.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button />}>Close</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
