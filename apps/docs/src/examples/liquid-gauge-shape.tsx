import { LiquidGauge } from "glowyx-ui";

/** A glass that is wider at its rim, in a box of 100 by 100. */
const glass = "M20 0H80L72 93a8 8 0 0 1 -8 7H36a8 8 0 0 1 -8 -7Z";

export default function LiquidGaugeShape() {
  return (
    <LiquidGauge
      shape="custom"
      path={glass}
      value={5}
      max={8}
      label="Glasses of water"
      showLabel
      locale="en-US"
    />
  );
}
