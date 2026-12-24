"use client";

import { Button, InlineMessage } from "glowyx-ui";
import { useEffect, useState } from "react";

const messages = {
  idle: { tone: "default", text: null },
  saving: { tone: "loading", text: "Saving…" },
  saved: { tone: "success", text: "All changes saved" },
} as const;

export default function InlineMessageChanging() {
  const [state, setState] = useState<keyof typeof messages>("idle");
  const { tone, text } = messages[state];

  // Stands in for a request to your server.
  useEffect(() => {
    if (state !== "saving") return;
    const timer = setTimeout(() => setState("saved"), 1500);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => setState("saving")}>Save changes</Button>
      {/* Always there, also with nothing to say: only then do screen readers read what comes. */}
      <InlineMessage live="polite" tone={tone}>
        {text}
      </InlineMessage>
    </div>
  );
}
