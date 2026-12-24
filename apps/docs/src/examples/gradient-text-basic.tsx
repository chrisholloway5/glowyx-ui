"use client";

import { Button, GradientText } from "glowyx-ui";
import { useState } from "react";

export default function GradientTextBasic() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        Ship it <GradientText paused={paused}>today</GradientText>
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
