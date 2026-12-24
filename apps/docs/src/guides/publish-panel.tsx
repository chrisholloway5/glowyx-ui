"use client";

import { Switch } from "glowyx-ui";
import { useId, useState } from "react";
import { PublishButton } from "../snippets/stop-action";

/** The printed button at work, with the state that it asks for. */
export function PublishPanel() {
  const [saved, setSaved] = useState(false);
  const label = useId();
  return (
    <div className="flex min-h-40 flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-lg border border-border bg-card p-6">
      <span data-needs-script="" className="flex items-center gap-3">
        <Switch aria-labelledby={label} checked={saved} onCheckedChange={setSaved} />
        <code id={label} className="font-mono text-code">
          saved
        </code>
      </span>
      <PublishButton saved={saved} />
    </div>
  );
}
