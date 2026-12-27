"use client";

import { useScript } from "glowyx-ui";
import { useId, useState } from "react";

const analytics = `data:text/javascript,window.siteAnalytics = { ready: true };`;

export default function UseScriptConsent() {
  const id = useId();
  const [allowed, setAllowed] = useState(false);
  // The script waits for consent: null loads nothing, and taking it away stops nothing that ran.
  const status = useScript(allowed ? analytics : null);

  return (
    <div className="w-full max-w-sm space-y-3">
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          checked={allowed}
          onChange={(event) => setAllowed(event.target.checked)}
        />
        <label htmlFor={id}>Allow the analytics script</label>
      </div>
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
