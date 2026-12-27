"use client";

import { Button, Checkbox, useSelection } from "glowyx-ui";
import { Trash2 } from "lucide-react";

const files = [
  { id: "report", name: "Quarterly report.pdf" },
  { id: "budget", name: "Budget 2025.xlsx" },
  { id: "notes", name: "Meeting notes.md" },
];

export default function UseSelectionBar() {
  const selection = useSelection({ ids: files.map((file) => file.id) });
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <Checkbox aria-label="Choose every file" {...selection.allProps} />
        <span role="status" aria-live="polite" className="text-sm">
          {selection.count === 0 ? "No file chosen" : `${selection.count} chosen`}
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-2">
            <Checkbox aria-label={`Choose ${file.name}`} {...selection.itemProps(file.id)} />
            <span className="text-sm">{file.name}</span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={selection.count === 0} onClick={selection.clear}>
          Clear
        </Button>
        <Button size="sm" variant="outline" disabled={selection.count === 0}>
          <Trash2 aria-hidden="true" />
          Delete {selection.count}
        </Button>
      </div>
    </div>
  );
}
