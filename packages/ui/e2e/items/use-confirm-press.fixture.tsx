import { Dialog, DialogContent, DialogTitle, DialogTrigger, useConfirmPress } from "glowyx-ui";
import { useRef, useState } from "react";

function Delete() {
  const ref = useRef<HTMLButtonElement>(null);
  const [gone, setGone] = useState(false);
  const { armed, press } = useConfirmPress(ref, { onConfirm: () => setGone(true) });
  return (
    <>
      <button ref={ref} type="button" onClick={press}>
        {armed ? "Press again to delete" : "Delete"}
      </button>
      {gone && <p>Gone</p>}
    </>
  );
}

export const InDialog = () => (
  <Dialog>
    <DialogTrigger>Open</DialogTrigger>
    <DialogContent>
      <DialogTitle>Draft</DialogTitle>
      <Delete />
    </DialogContent>
  </Dialog>
);
