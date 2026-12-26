import { BatteryLevelIcon, SignalLevelIcon, WifiLevelIcon } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function Levels() {
  const [on, setOn] = useState(false);
  return (
    <div style={{ background: "rgb(200 0 0)", color: "white" }}>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      {/* It is full and begins to charge. */}
      <BatteryLevelIcon data-testid="battery" level={1} charging={on} size={96} />
      <BatteryLevelIcon data-testid="half" level={0.5} size={96} />
      <BatteryLevelIcon data-testid="upright" level={0.5} orientation="vertical" size={96} />
      {/* It searches, and finds two bars of three. */}
      <WifiLevelIcon data-testid="wifi" level={0.6} searching={!on} size={96} />
      {/* It is switched off. */}
      <SignalLevelIcon data-testid="signal" level={0.5} off={on} size={96} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Levels />);
