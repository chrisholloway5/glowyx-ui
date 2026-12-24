"use client";

import { Button, Countdown, CountdownEnd } from "glowyx-ui";
import { useState } from "react";

export default function CountdownEndExample() {
  const [to, setTo] = useState<number | null>(null);
  const [draws, setDraws] = useState(0);
  return (
    <div className="flex flex-col items-center gap-4">
      <Countdown
        to={to}
        variant="tiles"
        size="lg"
        units={["minute", "second"]}
        aria-label="Until the draw"
        onEnd={() => setDraws(draws + 1)}
      >
        <CountdownEnd className="font-medium text-2xl">And the winner is number 27</CountdownEnd>
      </Countdown>
      <Button variant="outline" onClick={() => setTo(Date.now() + 10_000)}>
        Draw in ten seconds
      </Button>
      <p className="text-muted-foreground text-sm">Draws so far: {draws}</p>
    </div>
  );
}
