"use client";

import {
  Checkbox,
  Label,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
} from "glowyx-ui";
import { CopyIcon, DownloadIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

const start = [
  { name: "Budget 2027.xlsx", size: "48 KB" },
  { name: "Contract.pdf", size: "1.2 MB" },
  { name: "Floor plan.png", size: "3.4 MB" },
  { name: "Logo.svg", size: "6 KB" },
  { name: "Meeting notes.md", size: "12 KB" },
  { name: "Team photo.jpg", size: "5.1 MB" },
];

export default function SelectionBarBasic() {
  const [files, setFiles] = useState(start);
  const [selected, setSelected] = useState<string[]>([]);

  function copy() {
    const copies = files
      .filter(({ name }) => selected.includes(name))
      .map((file) => ({ ...file, name: `Copy of ${file.name}` }));
    setFiles([
      ...files.filter(({ name }) => !copies.some((copy) => copy.name === name)),
      ...copies,
    ]);
    setSelected([]);
  }

  /** The button shows a spinner until the promise is settled. */
  async function remove() {
    await new Promise((done) => setTimeout(done, 1000));
    setFiles((now) => now.filter(({ name }) => !selected.includes(name)));
    setSelected([]);
  }

  return (
    <div className="min-h-80 w-full max-w-lg">
      <ul aria-label="Files" className="divide-y divide-border">
        {files.map(({ name, size }) => (
          <li key={name}>
            <Label className="flex items-center gap-3 px-2 py-3 font-normal">
              <Checkbox
                checked={selected.includes(name)}
                onCheckedChange={(checked) =>
                  setSelected((now) =>
                    checked ? [...now, name] : now.filter((other) => other !== name),
                  )
                }
              />
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <span className="text-muted-foreground tabular-nums">{size}</span>
            </Label>
          </li>
        ))}
      </ul>
      <SelectionBar count={selected.length} onClear={() => setSelected([])}>
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction icon={<DownloadIcon />} onClick={() => setSelected([])}>
            Download
          </SelectionBarAction>
          <SelectionBarAction icon={<CopyIcon />} onClick={copy}>
            Copy
          </SelectionBarAction>
          <SelectionBarAction icon={<Trash2Icon />} variant="destructive" onClick={remove}>
            Delete
          </SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
    </div>
  );
}
