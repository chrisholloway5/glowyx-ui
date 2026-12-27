"use client";

import {
  AnimatedCopyIcon,
  AnimatedEditIcon,
  AnimatedSaveIcon,
  AnimatedTrashIcon,
  IconButton,
  TooltipProvider,
} from "glowyx-ui";
import { useState } from "react";

const actions = [
  { label: "Rename", Icon: AnimatedEditIcon, done: "Give the recipe another name" },
  { label: "Copy", Icon: AnimatedCopyIcon, done: "Copied: Plum cake (2)" },
  { label: "Save", Icon: AnimatedSaveIcon, done: "Saved" },
  { label: "Delete", Icon: AnimatedTrashIcon, done: "Deleted" },
];

export default function AnimatedActionsToolbar() {
  const [last, setLast] = useState("Plum cake");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <TooltipProvider>
        <div className="flex gap-1">
          {actions.map(({ label, Icon, done }) => (
            <IconButton key={label} label={label} onClick={() => setLast(done)}>
              <Icon />
            </IconButton>
          ))}
        </div>
      </TooltipProvider>
      <p role="status" className="text-muted-foreground text-sm">
        {last}
      </p>
    </div>
  );
}
