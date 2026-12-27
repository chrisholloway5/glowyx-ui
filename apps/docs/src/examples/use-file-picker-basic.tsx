"use client";

import {
  Button,
  checkFiles,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  useFilePicker,
} from "glowyx-ui";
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
    <div className="flex flex-col items-start gap-3">
      <Menu>
        <MenuTrigger render={<Button variant="outline" />}>Add to the order</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={pick}>A photo or a PDF…</MenuItem>
          <MenuItem onClick={() => setNote("An empty note is there.")}>An empty note</MenuItem>
        </MenuContent>
      </Menu>
      <p role="status" className="text-muted-foreground text-sm">
        {note}
      </p>
    </div>
  );
}
