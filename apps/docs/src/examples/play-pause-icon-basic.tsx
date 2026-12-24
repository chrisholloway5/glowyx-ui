"use client";

import { Button, PlayPauseIcon } from "glowyx-ui";
import { useState } from "react";

export default function PlayPauseIconBasic() {
  const [playing, setPlaying] = useState(false);
  return (
    <Button
      size="icon-lg"
      aria-label={playing ? "Pause" : "Play"}
      onClick={() => setPlaying(!playing)}
    >
      <PlayPauseIcon on={playing} size="md" />
    </Button>
  );
}
