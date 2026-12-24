"use client";

import { Button, GradientText } from "glowyx-ui";
import { useState } from "react";

// Mixing each colour with the text colour keeps it readable in light and dark mode.
const violet = "color-mix(in oklab, oklch(0.6 0.22 300) 70%, var(--foreground))";
const teal = "color-mix(in oklab, oklch(0.62 0.13 190) 70%, var(--foreground))";

export default function GradientTextCustom() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        <GradientText colors={[violet, teal]} duration={10} paused={paused}>
          Slow and calm
        </GradientText>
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
