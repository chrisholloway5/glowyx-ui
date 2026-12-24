"use client";

import { Button, ChevronToggleIcon } from "glowyx-ui";
import { useState } from "react";

const looks = [
  { name: "Flip", motion: "flip" },
  { name: "Turn", motion: "turn" },
  { name: "Quarter", motion: "quarter" },
  { name: "Pair", motion: "flip", pair: true },
  { name: "Quarter pair", motion: "quarter", pair: true },
] as const;

export default function ChevronToggleIconMotions() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
        {looks.map(({ name, ...look }) => (
          <li key={name} className="flex flex-col items-center gap-2">
            <ChevronToggleIcon {...look} size={32} on={open} />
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
