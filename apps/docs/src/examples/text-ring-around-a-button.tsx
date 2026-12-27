"use client";

import { Button, TextRing } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

export default function TextRingAroundAButton() {
  const [playing, setPlaying] = useState(false);

  return (
    <TextRing text="The story of one chair" size="lg" spin={playing ? "always" : "hover"}>
      <Button
        aria-label={playing ? "Pause the film" : "Play the film"}
        className="size-16 rounded-full"
        onClick={() => setPlaying(!playing)}
      >
        {playing ? <Pause className="size-6" /> : <Play className="size-6" />}
      </Button>
    </TextRing>
  );
}
