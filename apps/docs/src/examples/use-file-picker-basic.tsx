"use client";

import { Button, checkFiles, useFilePicker } from "glowyx-ui";
import { useState } from "react";

export default function UseFilePickerBasic() {
  const { open } = useFilePicker({ accept: "image/*,.pdf" });
  const [note, setNote] = useState("Nothing chosen yet.");

  async function pick() {
    const [file] = await open();
    if (!file) {
      setNote("Nothing chosen.");
      return;
    }
    // accept only filters the dialog: people can still choose anything.
    const { refused } = checkFiles([file], { accept: "image/*,.pdf", maxSize: 5_000_000 });
    setNote(refused[0] ? `${file.name} doesn't fit.` : `${file.name} is ready.`);
  }

  return (
    <div
      role="menu"
      aria-label="Import"
      className="flex w-64 flex-col gap-1 rounded-lg border border-border p-1"
    >
      <Button role="menuitem" variant="ghost" className="justify-start" onClick={pick}>
        Import a photo or a PDF…
      </Button>
      <p role="status" className="px-2 pb-1 text-muted-foreground text-sm">
        {note}
      </p>
    </div>
  );
}
