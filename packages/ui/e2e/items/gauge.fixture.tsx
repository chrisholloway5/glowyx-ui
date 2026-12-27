import { Gauge, type MeasureBand } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const zones: MeasureBand[] = [
  { to: 50, label: "Poor", tone: "error" },
  { to: 100, label: "Good", tone: "success" },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    {([180, 240, 300] as const).flatMap((sweep) =>
      [0, 98.765].map((value) => (
        <Gauge
          key={`${sweep} ${value}`}
          data-testid="needle"
          label="Score"
          value={value}
          bands={zones}
          sweep={sweep}
          indicator="needle"
          ticks
          size="sm"
          locale="en-US"
        />
      )),
    )}
    <Gauge
      data-testid="rest"
      label="Score"
      value={null}
      bands={zones}
      sweep={180}
      indicator="needle"
      ticks
      size="sm"
      locale="en-US"
    />
    <Gauge
      data-testid="ticks"
      label="Speed"
      value={12}
      max={1_200_000}
      ticks={[0, 300_000, 600_000, 900_000, 1_200_000]}
      size="sm"
      locale="en-US"
    />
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
