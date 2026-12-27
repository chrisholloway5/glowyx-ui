"use client";

import { Button, useFilePicker } from "glowyx-ui";
import { useState } from "react";

export default function UseFilePickerAwait() {
  const { open } = useFilePicker({ accept: "image/*" });
  const [photo, setPhoto] = useState<string | undefined>(undefined);

  // open() waits for the dialog, so a handler can ask for one photo and use it at once.
  async function onPick() {
    const [file] = await open();
    if (file) setPhoto(file.name);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={onPick}>Choose a photo</Button>
      <p role="status" className="text-muted-foreground text-sm">
        {photo ?? "No photo yet."}
      </p>
    </div>
  );
}
