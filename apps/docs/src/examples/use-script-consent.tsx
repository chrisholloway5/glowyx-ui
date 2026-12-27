"use client";

import { Checkbox, Label, useScript } from "glowyx-ui";
import { useState } from "react";

const analytics = `data:text/javascript,window.siteAnalytics = { ready: true };`;

export default function UseScriptConsent() {
  const [allowed, setAllowed] = useState(false);
  // The script waits for consent: null loads nothing, and taking it away stops nothing that ran.
  const status = useScript(allowed ? analytics : null);

  return (
    <div className="w-full max-w-sm space-y-3">
      <Label>
        <Checkbox checked={allowed} onCheckedChange={setAllowed} /> Allow the script that counts
        visits
      </Label>
      <p role="status" className="text-muted-foreground text-sm">
        {status === "ready"
          ? "Analytics are running."
          : status === "loading"
            ? "Loading the analytics…"
            : "Nothing is loaded yet."}
      </p>
    </div>
  );
}
