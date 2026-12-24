import { useIdle } from "glowyx-ui";
import { useState } from "react";

export function Page() {
  const [calls, setCalls] = useState(0);
  const idle = useIdle(1500, { tabs: "test", onIdle: () => setCalls(calls + 1) });
  return (
    <div style={{ height: 3000 }}>
      <output>{idle ? "away" : "here"}</output>
      <output data-testid="calls">{calls}</output>
    </div>
  );
}
