"use client";

import { Button, Checkbox, Label, useSelection } from "glowyx-ui";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";

const all = ["Quarterly report.pdf", "Budget.xlsx", "Meeting notes.md", "Floor plan.png"];

export default function UseSelectionBar() {
  const [files, setFiles] = useState(all);
  const selection = useSelection({ ids: files });
  const none = selection.count === 0;

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Label className="me-auto">
          <Checkbox {...selection.allProps} disabled={files.length === 0} />
          Every file
        </Label>
        <Button
          size="sm"
          variant="outline"
          disabled={none}
          focusableWhenDisabled
          onClick={() => {
            setFiles(files.filter((file) => !selection.has(file)));
            selection.clear();
          }}
        >
          <Trash2Icon aria-hidden="true" />
          Delete
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setFiles(all)}>
          Bring back
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {files.map((file) => (
          <li key={file}>
            <Label>
              <Checkbox {...selection.itemProps(file)} />
              {file}
            </Label>
          </li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {none ? "Nothing chosen" : `${selection.count} of ${files.length} chosen`}
      </p>
    </div>
  );
}
