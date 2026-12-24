"use client";

import { VoiceOrb } from "glowyx-ui";
import { SquareIcon } from "lucide-react";
import { useState } from "react";

export default function VoiceOrbInAButton() {
  const [speaks, setSpeaks] = useState(true);

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <VoiceOrb
        state={speaks ? "speaking" : "listening"}
        size="lg"
        aria-label={speaks ? "Interrupt" : "Let the assistant go on"}
        render={<button type="button" onClick={() => setSpeaks(!speaks)} />}
      >
        {speaks ? (
          <SquareIcon
            aria-hidden="true"
            className="fill-current text-white forced-colors:text-[ButtonText]"
          />
        ) : undefined}
      </VoiceOrb>
      <p role="status" className="text-muted-foreground text-sm">
        {speaks ? "Speaking. Press to interrupt." : "Go ahead, I’m listening."}
      </p>
    </div>
  );
}
