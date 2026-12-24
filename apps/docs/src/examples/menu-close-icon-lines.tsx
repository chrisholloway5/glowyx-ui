"use client";

import { Button, MenuCloseIcon } from "glowyx-ui";
import { useState } from "react";

const looks = [
  { name: "Three lines" },
  { name: "Two lines", lines: 2 },
  { name: "Short last line", align: "start" },
  { name: "Light", weight: "light" },
  { name: "Bold", weight: "bold" },
] as const;

export default function MenuCloseIconLines() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
        {looks.map(({ name, ...look }) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <MenuCloseIcon {...look} size={32} on={open} />
            {name}
          </li>
        ))}
      </ul>
      <Button variant="outline" aria-pressed={open} onClick={() => setOpen(!open)}>
        Show them open
      </Button>
    </div>
  );
}
