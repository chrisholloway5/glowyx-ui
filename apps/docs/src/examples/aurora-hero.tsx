"use client";

import { Aurora, Button } from "glowyx-ui";
import { useState } from "react";

export default function AuroraHero() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-72 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg px-6 text-center">
      <Aurora paused={paused} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Light that moves only while you can see it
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
