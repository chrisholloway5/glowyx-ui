"use client";

import {
  Button,
  Label,
  ShortcutsHelp,
  ShortcutsHelpContent,
  ShortcutsHelpTrigger,
  Switch,
  useHotkey,
} from "glowyx-ui";
import { useState } from "react";

const letters = [
  { keys: "a", label: "Archive" },
  { keys: "r", label: "Reply" },
  { keys: "s", label: "Give it a star" },
];

function Shortcut({ keys, enabled, run }: { keys: string; enabled: boolean; run: () => void }) {
  useHotkey(keys, run, { enabled });
  return null;
}

export default function ShortcutsHelpSwitchOff() {
  const [on, setOn] = useState(true);
  const [last, setLast] = useState("nothing yet");
  return (
    <div className="flex flex-col items-start gap-3">
      {/* The list that people read is the one that binds the keys. */}
      {letters.map(({ keys, label }) => (
        <Shortcut key={keys} keys={keys} enabled={on} run={() => setLast(label)} />
      ))}
      <p className="text-sm">
        Pressed last: <output>{last}</output>
      </p>
      <ShortcutsHelp hotkey={on ? ["mod+/", "?"] : "mod+/"}>
        <ShortcutsHelpTrigger showOnTouch render={<Button variant="outline" />}>
          Shortcuts for a message
        </ShortcutsHelpTrigger>
        <ShortcutsHelpContent
          title="Shortcuts for a message"
          columns={1}
          groups={[
            { title: "Letters", items: on ? letters : [] },
            { title: "Always", items: [{ keys: "mod+/", label: "Show this list" }] },
          ].filter(({ items }) => items.length > 0)}
          footer={
            <Label className="me-auto flex items-center gap-2">
              <Switch checked={on} onCheckedChange={setOn} />
              Shortcuts with single letters
            </Label>
          }
        />
      </ShortcutsHelp>
    </div>
  );
}
