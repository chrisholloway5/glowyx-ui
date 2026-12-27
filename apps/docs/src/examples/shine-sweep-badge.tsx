"use client";

import { Badge, Button, ShineSweep } from "glowyx-ui";
import { useState } from "react";

export default function ShineSweepBadge() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="flex items-center gap-2 text-lg">
        Night trains
        <Badge className="relative">
          New
          <ShineSweep playOn="interval" intensity={0.6} width={0.5} paused={paused} />
        </Badge>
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
