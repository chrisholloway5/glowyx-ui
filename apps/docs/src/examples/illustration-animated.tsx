"use client";

import { Button, Illustration } from "glowyx-ui";
import { useState } from "react";

export default function IllustrationAnimated() {
  const [sent, setSent] = useState(0);

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      {/* A new key makes a new picture, which moves again. */}
      <Illustration key={sent} animated>
        <rect x="46" y="38" width="108" height="76" rx="10" fill="var(--glowyx-art-surface)" />
        <path
          data-draw=""
          pathLength={1}
          d="m50 44 43 33a12 12 0 0 0 14 0l43-33"
          stroke="var(--glowyx-art-accent)"
        />
        <path d="M60 100h22" />
        <g data-pop="">
          <circle cx="150" cy="106" r="17" fill="var(--glowyx-art-accent)" stroke="none" />
          <path d="m142.5 106.5 5 5 10-10" stroke="var(--glowyx-art-surface)" />
        </g>
      </Illustration>
      <p>Your invitation is on its way.</p>
      <Button variant="outline" onClick={() => setSent(sent + 1)}>
        Send another
      </Button>
    </div>
  );
}
