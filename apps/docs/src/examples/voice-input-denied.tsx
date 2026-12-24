"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  useVoiceRecorder,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
} from "glowyx-ui";
import { useState } from "react";

export default function VoiceInputDenied() {
  const voice = useVoiceRecorder();
  /** As after somebody chose Block. */
  const [blocked, setBlocked] = useState(true);
  return (
    <PromptInput className="w-full max-w-xl" onSubmit={() => {}}>
      <VoiceInput
        {...voice}
        state={blocked ? "error" : voice.state}
        error={blocked ? "denied" : voice.error}
        labels={{
          error: (reason) =>
            reason === "denied"
              ? "The microphone is blocked. Press the icon beside the address, allow the microphone, and try again."
              : "The microphone doesn't work. Check that it is on, and try again.",
        }}
        onStart={() => {
          setBlocked(false);
          voice.start();
        }}
        onStop={voice.stop}
        onCancel={() => {
          setBlocked(false);
          voice.cancel();
        }}
      >
        <VoiceInputBar>
          <PromptInputTextarea placeholder="You can always type" />
        </VoiceInputBar>
        <PromptInputToolbar>
          <VoiceInputButton size="sm" />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </VoiceInput>
    </PromptInput>
  );
}
