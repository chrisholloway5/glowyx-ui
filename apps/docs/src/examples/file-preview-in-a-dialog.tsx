"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  FileItem,
  FilePreview,
} from "glowyx-ui";
import { useRef, useState } from "react";

const files = [
  new File(
    [
      "Kitchen, second visit\n\n",
      "The window wall is 3.42 m and not 3.60 m, so the tall unit moves to the door.\n",
      "Ines asks for a deeper sink. The worktop has room for it.\n\n",
      "Next: order the tiles before 12 January.\n",
    ],
    "Notes from the second visit.txt",
    { type: "text/plain" },
  ),
  new File(
    [JSON.stringify({ units: 7, worktop: "oak", tall: { at: "door", width: 0.6 } }, null, 2)],
    "plan.json",
    { type: "application/json" },
  ),
  new File(["PK"], "Drawings.zip", { type: "application/zip" }),
];

export default function FilePreviewInADialog() {
  const [open, setOpen] = useState(false);
  // It stays while the dialog closes, or the preview would be gone before the dialog is.
  const [file, setFile] = useState(files[0]);
  const pressed = useRef<HTMLElement | null>(null);

  return (
    <>
      <ul className="flex w-full max-w-sm flex-col gap-2">
        {files.map((each) => (
          <FileItem
            key={each.name}
            name={each.name}
            type={each.type}
            bytes={each.size}
            render={<li />}
            nameRender={
              <button
                type="button"
                onClick={(event) => {
                  pressed.current = event.currentTarget;
                  setFile(each);
                  setOpen(true);
                }}
              />
            }
          />
        ))}
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl" finalFocus={pressed}>
          <DialogHeader>
            <DialogTitle className="wrap-anywhere pe-8">{file?.name}</DialogTitle>
            <DialogDescription>Attached by Tom for the new kitchen</DialogDescription>
          </DialogHeader>
          {file && <FilePreview file={file} height="50vh" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
