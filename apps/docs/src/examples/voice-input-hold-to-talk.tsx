"use client";

import {
  formatClock,
  useVoiceRecorder,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
} from "glowyx-ui";
import { useState } from "react";

export default function VoiceInputHoldToTalk() {
  const [length, setLength] = useState<number>();
  const voice = useVoiceRecorder({ onComplete: (_sound, { duration }) => setLength(duration) });
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3">
      <VoiceInput {...voice} onStart={voice.start} onStop={voice.stop} onCancel={voice.cancel}>
        {/* Keeps the room for the bar, so that the button stays under the finger. */}
        <div className="flex min-h-12 w-full flex-col justify-center">
          <VoiceInputBar />
        </div>
        <VoiceInputButton mode="hold" variant="default" size="lg" />
      </VoiceInput>
      <p role="status" className="text-center text-muted-foreground text-sm">
        {length === undefined
          ? "Hold the button and talk. Slide off it to cancel."
          : `Your message is ${formatClock(length / 1000)} long.`}
      </p>
    </div>
  );
}
