"use client";

import { Listbox, ListboxItem } from "glowyx-ui";
import { FileSpreadsheetIcon, FileTextIcon, FolderIcon, ImageIcon } from "lucide-react";
import { useState } from "react";

const files = [
  { name: "Contracts", about: "12 files", icon: <FolderIcon /> },
  { name: "Budget 2026", about: "48 kB", icon: <FileSpreadsheetIcon /> },
  { name: "Floor plan", about: "2.1 MB", icon: <ImageIcon /> },
  { name: "Minutes of June", about: "96 kB", icon: <FileTextIcon /> },
  { name: "Minutes of July", about: "102 kB", icon: <FileTextIcon /> },
];

export default function ListboxExtended() {
  const [chosen, setChosen] = useState(["Floor plan", "Minutes of June"]);
  const [opened, setOpened] = useState("");
  return (
    <div className="flex w-full max-w-72 flex-col gap-2">
      <Listbox
        aria-label="Files"
        multiple="extended"
        value={chosen}
        onValueChange={setChosen}
        onItemAction={setOpened}
      >
        {files.map(({ name, about, icon }) => (
          <ListboxItem key={name} value={name} icon={icon} description={about}>
            {name}
          </ListboxItem>
        ))}
      </Listbox>
      <p className="text-muted-foreground text-sm">
        {chosen.length} of {files.length} selected{opened && `, ${opened} opened`}
      </p>
    </div>
  );
}
