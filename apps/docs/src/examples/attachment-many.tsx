"use client";

import { Attachment, AttachmentList, Button } from "glowyx-ui";
import { useState } from "react";

const names = [
  "Terrace.pdf",
  "Kitchen.pdf",
  "Measures.xlsx",
  "Offer from the carpenter.docx",
  "Offer from the painter.docx",
  "Colours.sketch",
  "Interview.mp3",
  "Walk through the house.mp4",
  "Permit.pdf",
  "Neighbours.csv",
  "Everything from last year.zip",
  "Notes.txt",
];

export default function AttachmentMany() {
  const [files, setFiles] = useState(names);
  const left = names.filter((name) => !files.includes(name));

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <AttachmentList layout="scroll" label={`${files.length} attachments`}>
        {files.map((name) => (
          <Attachment
            key={name}
            name={name}
            onRemove={() => setFiles((all) => all.filter((each) => each !== name))}
          />
        ))}
      </AttachmentList>
      <Button
        variant="outline"
        size="sm"
        disabled={left.length === 0}
        focusableWhenDisabled
        onClick={() => setFiles((all) => [...all, ...left.slice(0, 1)])}
      >
        Add one again
      </Button>
    </div>
  );
}
