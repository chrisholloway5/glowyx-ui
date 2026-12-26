"use client";

import {
  Button,
  Kbd,
  ShortcutsHelp,
  ShortcutsHelpContent,
  type ShortcutsHelpGroup,
  ShortcutsHelpTrigger,
} from "glowyx-ui";
import { Keyboard } from "lucide-react";

const groups: ShortcutsHelpGroup[] = [
  {
    title: "Everywhere",
    items: [
      { keys: "mod+k", label: "Find a page or a command" },
      { keys: "g then h", label: "Go to the start page" },
      { keys: "?", label: "Show this list" },
    ],
  },
  {
    title: "In a list",
    items: [
      { keys: ["j", "down"], label: "Next entry" },
      { keys: ["k", "up"], label: "Previous entry" },
      { keys: "x", label: "Select the entry" },
    ],
  },
  {
    title: "In an entry",
    items: [
      { keys: "e", label: "Edit" },
      { keys: "mod+enter", label: "Save and close" },
      { keys: "mod+z", label: "Undo", description: "Up to fifty steps back" },
    ],
  },
];

export default function ShortcutsHelpBasic() {
  return (
    <ShortcutsHelp>
      <div className="flex flex-wrap items-center gap-4">
        <ShortcutsHelpTrigger showOnTouch render={<Button variant="outline" />}>
          <Keyboard aria-hidden="true" />
          Keyboard shortcuts
        </ShortcutsHelpTrigger>
        <p className="text-muted-foreground text-sm">
          or press <Kbd>?</Kbd>
        </p>
      </div>
      <ShortcutsHelpContent groups={groups} />
    </ShortcutsHelp>
  );
}
