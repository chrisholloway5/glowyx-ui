"use client";

import { Button, useRovingFocus } from "glowyx-ui";
import { XIcon } from "lucide-react";
import { useRef, useState } from "react";

const all = ["kiln-plan.pdf", "glazes.csv", "shelf-front.jpg", "invoice-0412.pdf"];

export default function UseRovingFocusRemoving() {
  const [files, setFiles] = useState(all);
  const attach = useRef<HTMLButtonElement>(null);
  const { rootProps, itemProps } = useRovingFocus({ orientation: "both" });
  const remove = (file: string) => {
    setFiles((before) => before.filter((other) => other !== file));
    // The hook hands the focus to the next item. After the last one there is none.
    if (files.length === 1) attach.current?.focus();
  };
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <div
        role="toolbar"
        aria-label="Remove attachments"
        className="flex min-h-9 flex-wrap items-center gap-2"
        {...rootProps}
      >
        {files.map((file) => (
          <Button
            key={file}
            variant="outline"
            size="sm"
            aria-label={`Remove ${file}`}
            onClick={() => remove(file)}
            {...itemProps(file)}
          >
            {file}
            <XIcon aria-hidden="true" />
          </Button>
        ))}
        {files.length === 0 && <p className="text-muted-foreground text-sm">Nothing attached.</p>}
      </div>
      <Button ref={attach} variant="secondary" size="sm" onClick={() => setFiles(all)}>
        Attach them again
      </Button>
    </div>
  );
}
