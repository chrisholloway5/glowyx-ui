"use client";

import { Button, useFilePicker } from "glowyx-ui";
import { useState } from "react";

export default function UseFilePickerFolder() {
  const { open } = useFilePicker({ directory: true });
  const [files, setFiles] = useState<File[]>([]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Button className="self-start" onClick={() => open().then(setFiles)}>
        Choose a folder
      </Button>
      {files.length === 0 ? (
        <p className="text-muted-foreground text-sm">No folder chosen yet.</p>
      ) : (
        <ul className="flex max-h-40 flex-col gap-1 overflow-auto text-sm">
          {files.map((file) => (
            <li key={file.webkitRelativePath} className="truncate">
              {file.webkitRelativePath}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
