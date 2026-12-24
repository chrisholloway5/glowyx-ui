import { useState } from "react";
import { LiquidGauge } from "../../src/components/charts/liquid-gauge.js";

export function Wave() {
  const [playing, setPlaying] = useState<boolean | undefined>(undefined);
  return (
    <>
      <LiquidGauge value={50} label="Tank" wave="moving" playing={playing} locale="en-US" />
      <button type="button" onClick={() => setPlaying(!playing)}>
        {playing ? "Pause" : "Play"}
      </button>
    </>
  );
}
