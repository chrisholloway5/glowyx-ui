import { Gauge } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Gauge
      data-testid="half"
      label="Speed"
      value={132}
      max={120}
      sweep={180}
      indicator="needle"
      ticks
      locale="en-US"
    />
    <Gauge
      data-testid="long"
      label="Visits"
      value={123456789}
      max={200000000}
      size="sm"
      locale="en-US"
    />
  </>,
);
