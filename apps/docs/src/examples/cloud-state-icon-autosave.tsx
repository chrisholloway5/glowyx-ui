"use client";

import { CloudStateIcon, Label, Switch, Textarea } from "glowyx-ui";
import { useEffect, useId, useState } from "react";

const words = {
  saved: "All changes saved",
  saving: "Saving",
  offline: "Offline, kept on this device",
};

export default function CloudStateIconAutosave() {
  const id = useId();
  const [text, setText] = useState("Buy lemons.\nCall the plumber about the tap.");
  const [saved, setSaved] = useState(text);
  const [offline, setOffline] = useState(false);
  const changed = text !== saved;
  const state = !changed ? "saved" : offline ? "offline" : "saving";

  // Stands for the server, which has the text a moment after the last key.
  useEffect(() => {
    if (!changed || offline) return;
    const timer = setTimeout(() => setSaved(text), 700);
    return () => clearTimeout(timer);
  }, [changed, offline, text]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <label htmlFor={id} className="font-medium">
          Notes
        </label>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <CloudStateIcon state={state} />
          {words[state]}
        </span>
      </div>
      <Textarea id={id} rows={4} value={text} onChange={(event) => setText(event.target.value)} />
      <Label>
        <Switch checked={offline} onCheckedChange={setOffline} />
        No connection
      </Label>
    </div>
  );
}
