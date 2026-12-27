"use client";

import { Button, WaveText } from "glowyx-ui";
import { useState } from "react";

export default function WaveTextGreeting() {
  const [visit, setVisit] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <h3 className="font-semibold text-4xl tracking-tight sm:text-5xl">
        <WaveText key={visit} height="high" repeat={1} className="text-foreground">
          Good to see you
        </WaveText>
      </h3>
      <Button
        variant="outline"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setVisit(visit + 1)}
      >
        Play again
      </Button>
    </div>
  );
}
