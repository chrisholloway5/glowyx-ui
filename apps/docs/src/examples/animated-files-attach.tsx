"use client";

import { AnimatedAttachmentIcon, AnimatedFileCheckIcon, Button } from "glowyx-ui";
import { useState } from "react";

const files = ["Floor plan.pdf", "Offer from the carpenter.docx", "Photos of the kitchen.zip"];

export default function AnimatedFilesAttach() {
  const [count, setCount] = useState(1);
  return (
    <div className="grid w-full max-w-xs justify-items-start gap-4">
      <ul className="grid gap-2 text-sm">
        {files.slice(0, count).map((file) => (
          <li key={file} className="flex items-center gap-2">
            {/* It plays once, as its row comes in. */}
            <AnimatedFileCheckIcon trigger="view" className="text-success" />
            {file}
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => setCount(count === files.length ? 1 : count + 1)}>
        <AnimatedAttachmentIcon />
        {count === files.length ? "Begin again" : "Attach a file"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {count === 1 ? "1 file attached" : `${count} files attached`}
      </p>
    </div>
  );
}
