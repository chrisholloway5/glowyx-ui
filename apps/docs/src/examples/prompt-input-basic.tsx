"use client";

import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from "glowyx-ui";
import { useState } from "react";

export default function PromptInputBasic() {
  const [sent, setSent] = useState("");
  return (
    <div className="w-full max-w-xl space-y-3">
      <PromptInput onSubmit={({ text }) => setSent(text)}>
        <PromptInputTextarea placeholder="Ask about your trip" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="wrap-anywhere min-h-5 px-4 text-muted-foreground text-sm">
        {sent && `Sent: ${sent}`}
      </p>
    </div>
  );
}
