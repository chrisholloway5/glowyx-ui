"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  usePromptInput,
  useVoiceRecorder,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
} from "glowyx-ui";
import { useRef, useState } from "react";

/** Stands for your own service, which gets the sound and answers with the words. */
async function transcribe(_sound: Blob) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return "Remind me on Friday to water the plants.";
}

function Prompt() {
  const { insertText } = usePromptInput();
  const [writing, setWriting] = useState(false);
  /** Counts the recordings, so that the words of one that was cancelled don't come in after all. */
  const latest = useRef(0);
  const voice = useVoiceRecorder({
    onComplete: async (sound) => {
      const own = ++latest.current;
      setWriting(true);
      const words = await transcribe(sound);
      if (own !== latest.current) return;
      setWriting(false);
      insertText(words, { spaced: true });
    },
  });
  return (
    <VoiceInput
      {...voice}
      state={writing ? "transcribing" : voice.state}
      onStart={voice.start}
      onStop={voice.stop}
      onPause={voice.pause}
      onResume={voice.resume}
      onCancel={() => {
        latest.current++;
        setWriting(false);
        voice.cancel();
      }}
    >
      <VoiceInputBar>
        <PromptInputTextarea placeholder="Type, or record what you want to say" />
      </VoiceInputBar>
      <PromptInputToolbar>
        <VoiceInputButton size="sm" />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </VoiceInput>
  );
}

export default function VoiceInputRecord() {
  return (
    <PromptInput className="w-full max-w-xl" onSubmit={() => {}}>
      <Prompt />
    </PromptInput>
  );
}
