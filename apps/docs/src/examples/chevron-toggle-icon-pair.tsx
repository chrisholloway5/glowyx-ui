"use client";

import { Button, ChevronToggleIcon } from "glowyx-ui";
import { useState } from "react";

const lines = [
  "Preheat the oven to 230 °C.",
  "Mix the flour, the water and the salt.",
  "Knead the dough for ten minutes.",
  "Let it rest for an hour.",
  "Bake it for 35 minutes.",
];

export default function ChevronToggleIconPair() {
  const [open, setOpen] = useState(false);
  // Closed, only the step in the middle shows, and the list grows both ways from it.
  const shown = open ? lines : lines.slice(2, 3);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChevronToggleIcon pair />
        All steps
      </Button>
      <ol start={open ? 1 : 3} className="list-decimal space-y-1 ps-6 text-sm">
        {shown.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
    </div>
  );
}
