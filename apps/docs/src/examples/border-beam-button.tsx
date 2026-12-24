"use client";

import { BorderBeam, Button } from "glowyx-ui";
import { useState } from "react";

export default function BorderBeamButton() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col items-center gap-6">
      <Button variant="outline" className="relative">
        Start a project
        <BorderBeam length={64} paused={paused} />
      </Button>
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
