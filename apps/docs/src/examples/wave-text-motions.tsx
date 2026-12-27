"use client";

import { Button, WaveText } from "glowyx-ui";
import { useState } from "react";

const motions = [
  { motion: "rise", text: "Letters rise" },
  { motion: "light", text: "A light passes" },
  { motion: "both", text: "Or the two together" },
] as const;

export default function WaveTextMotions() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="flex flex-wrap justify-center gap-x-10 gap-y-4 text-xl">
        {motions.map(({ motion, text }) => (
          <li key={motion}>
            <WaveText motion={motion} paused={paused}>
              {text}
            </WaveText>
          </li>
        ))}
      </ul>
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
