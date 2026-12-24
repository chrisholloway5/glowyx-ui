"use client";

import { Button, Waves } from "glowyx-ui";
import { useState } from "react";

export default function WavesHero() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-96 w-full flex-col items-center gap-6 overflow-hidden rounded-lg px-6 pt-10 pb-48 text-center">
      <Waves paused={paused} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Calm on the surface, quick underneath
      </p>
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
