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

/** Three that are wider than their place, two of them with a target beside the vessel. */
export function Narrow() {
  return (
    <>
      {[
        { width: 90, target: 25 },
        { width: 90, target: undefined },
        { width: 250, target: 90 },
      ].map(({ width, target }) => (
        <div key={`${width} ${target}`} data-place="" style={{ width }}>
          <LiquidGauge value={40} label="Tank" size="lg" target={target} locale="en-US" />
        </div>
      ))}
    </>
  );
}
