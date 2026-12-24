"use client";

import { Button, PlayPauseIcon, RepeatModeIcon, ShuffleToggleIcon, Toggle } from "glowyx-ui";
import { useState } from "react";

const next = { off: "all", all: "one", one: "off" } as const;

export default function RepeatModeIconPlayer() {
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<keyof typeof next>("all");
  return (
    <div className="flex items-center gap-3">
      <Toggle
        size="icon"
        aria-label="Shuffle"
        defaultPressed
        className="data-pressed:border-transparent data-pressed:bg-transparent"
      >
        <ShuffleToggleIcon size="lg" />
      </Toggle>
      <Button
        size="icon-lg"
        className="rounded-full"
        aria-label={playing ? "Pause" : "Play"}
        onClick={() => setPlaying(!playing)}
      >
        <PlayPauseIcon on={playing} size="md" />
      </Button>
      {/* Three states, which aria-pressed can't say, so the name holds the state. */}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Repeat: ${mode}`}
        onClick={() => setMode(next[mode])}
      >
        <RepeatModeIcon mode={mode} size="lg" />
      </Button>
      <p role="status" className="sr-only">
        Repeat: {mode}
      </p>
    </div>
  );
}
