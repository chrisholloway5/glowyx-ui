"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptSuggestion,
  PromptSuggestions,
  usePromptInput,
} from "glowyx-ui";
import { useState } from "react";

function Ideas() {
  const { setText, focus } = usePromptInput();
  return (
    <PromptSuggestions
      size="sm"
      label="Ideas"
      className="px-3 pb-2"
      onSuggestionClick={(value) => {
        setText(value);
        // People write on from here.
        focus();
      }}
    >
      <PromptSuggestion value="Write a thank-you note to ">Thank somebody</PromptSuggestion>
      <PromptSuggestion value="Say no, kindly, to ">Say no kindly</PromptSuggestion>
      <PromptSuggestion value="Invite the neighbours to ">Invite people</PromptSuggestion>
    </PromptSuggestions>
  );
}

export default function PromptSuggestionsFillThePrompt() {
  const [sent, setSent] = useState("");
  return (
    <div className="w-full max-w-xl space-y-3">
      <PromptInput onSubmit={({ text }) => setSent(text)}>
        <PromptInputTextarea placeholder="What should the letter say?" />
        <Ideas />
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
