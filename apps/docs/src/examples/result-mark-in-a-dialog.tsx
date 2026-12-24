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
  ResultMark,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function ResultMarkInADialog() {
  const [deleted, setDeleted] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  // The button that was pressed is gone, so the focus goes to the news, which is then read out.
  useEffect(() => {
    if (deleted) title.current?.focus();
  }, [deleted]);

  return (
    <Dialog onOpenChangeComplete={(open) => !open && setDeleted(false)}>
      <DialogTrigger render={<Button variant="outline" />}>Delete workspace</DialogTrigger>
      <DialogContent>
        {deleted ? (
          <>
            <ResultMark variant="solid" className="mx-auto mt-4" />
            {/* The close button is up beside the mark, so the words need no room for it. */}
            <DialogHeader className="pe-0 text-center">
              <DialogTitle ref={title} tabIndex={-1} className="outline-none">
                Workspace deleted
              </DialogTitle>
              <DialogDescription>
                You can restore it within 30 days from your account settings.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-center">
              <DialogClose render={<Button />}>Done</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Delete this workspace?</DialogTitle>
              <DialogDescription>
                Its four projects go with it, and its members lose access at once.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button variant="destructive" onClick={() => setDeleted(true)}>
                Delete workspace
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
