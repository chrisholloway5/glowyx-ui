import { Button, useDeviceTilt } from "glowyx-ui";
import { useState } from "react";

export function Level() {
  const [shakes, setShakes] = useState(0);
  const { status, tilt, start, stop } = useDeviceTilt({
    onShake: () => setShakes((count) => count + 1),
  });
  return (
    <>
      <Button onClick={status === "on" ? stop : () => void start()}>
        {status === "on" ? "Stop" : "Measure"}
      </Button>
      <p role="status">{status}</p>
      <p data-testid="tilt">{tilt ? `${tilt.front} ${tilt.side}` : "none"}</p>
      <p data-testid="shakes">{shakes}</p>
    </>
  );
}
