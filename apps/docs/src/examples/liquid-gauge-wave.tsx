"use client";

import { Button, LiquidGauge } from "glowyx-ui";
import { useState } from "react";

export default function LiquidGaugeWave() {
  const [playing, setPlaying] = useState(false);
  const [litres, setLitres] = useState(140);

  return (
    <div className="flex flex-col items-center gap-4">
      <LiquidGauge
        size="lg"
        wave="moving"
        playing={playing}
        value={litres}
        max={300}
        format={{ style: "unit", unit: "liter" }}
        label="Fermenter"
        locale="en-US"
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setPlaying(!playing)}>
          {playing ? "Pause the wave" : "Move the wave"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLitres(litres >= 300 ? 20 : Math.min(300, litres + 40))}
        >
          {litres >= 300 ? "Empty it" : "Add 40 L"}
        </Button>
      </div>
    </div>
  );
}
