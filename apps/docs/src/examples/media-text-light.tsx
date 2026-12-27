"use client";

import { Aurora, Button, MediaText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

// Much stronger than behind a page, where people read on it.
const bright = { "--glowyx-aurora-strength": 0.95 } as CSSProperties;
// Not the theme's own coral and sun: over the white of a page those are too pale for words.
const colors = ["#8a3fd0", "#e2563f", "#c9780a"] as const;

export default function MediaTextLight() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <MediaText
        media={<Aurora colors={colors} blur={30} style={bright} />}
        fallback="var(--glow-1)"
        paused={paused}
        render={<div />}
        className="font-black text-6xl leading-none tracking-tight sm:text-8xl"
      >
        After dark
      </MediaText>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
