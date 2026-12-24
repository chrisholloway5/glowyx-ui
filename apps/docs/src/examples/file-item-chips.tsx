"use client";

import { FileItem } from "glowyx-ui";
import { useState } from "react";

const start = [
  { name: "Notes from Tuesday.docx", bytes: 24_000 },
  { name: "Photo of the whiteboard.jpg", bytes: 1_900_000 },
  { name: "Budget.xlsx", bytes: 61_000 },
];

export default function FileItemChips() {
  const [files, setFiles] = useState(start);

  return (
    <ul aria-label="Attachments" className="flex max-w-lg flex-wrap gap-2">
      {files.map((file) => (
        <FileItem
          key={file.name}
          {...file}
          layout="chip"
          render={<li />}
          onRemove={() => setFiles((all) => all.filter(({ name }) => name !== file.name))}
        />
      ))}
    </ul>
  );
}
