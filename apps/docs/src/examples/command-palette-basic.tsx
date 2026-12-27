"use client";

import { CommandPalette, CommandPaletteContent, CommandPaletteTrigger } from "glowyx-ui";
import { useState } from "react";

const commands = [
  {
    label: "Go to",
    items: [{ label: "Projects" }, { label: "Calendar" }, { label: "Settings" }],
  },
  {
    label: "Actions",
    items: [{ label: "New project" }, { label: "Invite somebody" }, { label: "Sign out" }],
  },
];

export default function CommandPaletteBasic() {
  const [last, setLast] = useState("nothing yet");
  return (
    <div className="flex flex-col items-center gap-3">
      <CommandPalette>
        <CommandPaletteTrigger />
        <CommandPaletteContent items={commands} onItemClick={(item) => setLast(item.label)} />
      </CommandPalette>
      <p className="text-muted-foreground text-sm">Chosen last: {last}</p>
    </div>
  );
}
