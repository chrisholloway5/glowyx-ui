"use client";

import { FilePreview, Input, Label } from "glowyx-ui";
import { useState } from "react";

const notes = new File(
  [
    "Things to try here\n\n",
    "- a photo, a film or a song from this device\n",
    "- a PDF, which your browser's own viewer shows\n",
    "- a page of HTML, which is shown as text and never run\n",
    "- a ZIP, of which nobody can see anything\n",
  ],
  "Read me first.txt",
  { type: "text/plain" },
);

export default function FilePreviewChoose() {
  const [file, setFile] = useState(notes);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="file-preview-choose">Your file stays on this device</Label>
        <Input
          id="file-preview-choose"
          type="file"
          onChange={(event) => setFile(event.currentTarget.files?.[0] ?? notes)}
        />
      </div>
      <FilePreview file={file} height={280} />
    </div>
  );
}
