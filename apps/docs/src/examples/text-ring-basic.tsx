"use client";

import { Button, TextRing } from "glowyx-ui";
import { Hammer } from "lucide-react";
import { useState } from "react";

export default function TextRingBasic() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4">
      <TextRing text="Made by hand" paused={paused}>
        <Hammer aria-hidden="true" />
      </TextRing>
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
