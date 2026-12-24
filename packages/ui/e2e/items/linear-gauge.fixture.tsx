import { LinearGauge } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const speeds = [
  { id: "a", label: "Median", value: 180 },
  { id: "b", label: "Slowest tenth", value: 200 },
  { id: "c", label: "Slowest hundredth", value: 210 },
  { id: "d", label: "Slowest", value: 795 },
];
const milliseconds = { style: "unit", unit: "millisecond" } as const;

function Close() {
  return (
    <LinearGauge
      label="Response time"
      data-testid="close"
      values={speeds}
      max={800}
      ticks={9}
      format={milliseconds}
      locale="en-US"
    />
  );
}

function Upright() {
  return (
    <LinearGauge
      label="Response time"
      data-testid="upright"
      orientation="vertical"
      values={speeds}
      max={800}
      format={milliseconds}
      locale="en-US"
    />
  );
}

function Narrow() {
  return (
    <div style={{ width: "11rem" }}>
      <LinearGauge
        label="Response time"
        data-testid="narrow"
        orientation="vertical"
        values={speeds}
        max={800}
        format={milliseconds}
        locale="en-US"
      />
    </div>
  );
}

function End() {
  return (
    <LinearGauge
      label="Price"
      data-testid="end"
      value={1_000_000}
      max={1_000_000}
      format={{ style: "currency", currency: "USD" }}
      locale="en-US"
    />
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Close />
    <Upright />
    <Narrow />
    <End />
  </>,
);
