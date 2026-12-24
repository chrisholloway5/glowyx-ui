"use client";

import { Button, Typewriter } from "glowyx-ui";
import { useState } from "react";

export default function TypewriterSeveralTexts() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        Glowyx is for{" "}
        <Typewriter text={["landing pages", "dashboards", "side projects"]} paused={paused} />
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
