"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  useBrowserDictation,
  usePromptInput,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
} from "glowyx-ui";
import { useState } from "react";

function Prompt() {
  const { insertText } = usePromptInput();
  const voice = useBrowserDictation({
    onComplete: (words) => insertText(words, { spaced: true }),
  });
  return (
    <VoiceInput {...voice} onStart={voice.start} onStop={voice.stop} onCancel={voice.cancel}>
      <VoiceInputBar>
        <PromptInputTextarea placeholder="Type or dictate" />
      </VoiceInputBar>
      <PromptInputToolbar>
        {/* Not every browser can recognise speech. */}
        {voice.supported && <VoiceInputButton size="sm" />}
        <PromptInputSubmit />
      </PromptInputToolbar>
    </VoiceInput>
  );
}

export default function VoiceInputDictate() {
  const [sent, setSent] = useState("");
  return (
    <div className="w-full max-w-xl space-y-3">
      <PromptInput onSubmit={({ text }) => setSent(text)}>
        <Prompt />
      </PromptInput>
      <p role="status" className="wrap-anywhere min-h-5 px-4 text-muted-foreground text-sm">
        {sent
          ? `Sent: ${sent}`
          : "Your browser may send what you say to its maker, to turn it into text."}
      </p>
    </div>
  );
}
