"use client";

import { Button, Particles } from "glowyx-ui";
import { useState } from "react";

export default function ParticlesHero() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-96 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg px-6 text-center">
      <Particles paused={paused} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Dust in the light
      </p>
      <p className="max-w-md text-muted-foreground">
        Each speck glows as the light passes over it, then cools and goes quiet again.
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
