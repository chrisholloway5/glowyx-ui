"use client";

import { Button, Waves } from "glowyx-ui";
import { useState } from "react";

export default function WavesFromTheTop() {
  const [paused, setPaused] = useState(false);
  return (
    <footer className="relative isolate flex min-h-96 w-full flex-col items-center justify-end gap-6 overflow-hidden rounded-lg px-6 pt-60 pb-8 text-center">
      <Waves paused={paused} style={{ rotate: "180deg" }} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Ready when you are
      </p>
      <p className="text-muted-foreground text-sm">Made with care, and a little light.</p>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </footer>
  );
}
