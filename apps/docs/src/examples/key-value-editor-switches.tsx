"use client";

import { KeyValueEditor, type KeyValuePair } from "glowyx-ui";
import { useState } from "react";

const start: KeyValuePair[] = [
  { id: "status", key: "status", value: "open" },
  { id: "tag-1", key: "tag", value: "kitchen" },
  { id: "tag-2", key: "tag", value: "garden" },
  { id: "page", key: "page", value: "3", off: true },
];

export default function KeyValueEditorSwitchesExample() {
  const [pairs, setPairs] = useState(start);
  const used = pairs.filter(({ key, off }) => key && !off);
  const query = new URLSearchParams(used.map(({ key, value }) => [key, value]));

  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-3">
      <KeyValueEditor
        aria-label="Parameters"
        switches
        repeats
        value={pairs}
        onValueChange={(next) => setPairs(next)}
      />
      <p className="wrap-anywhere font-mono text-muted-foreground text-sm">/orders?{`${query}`}</p>
    </div>
  );
}
