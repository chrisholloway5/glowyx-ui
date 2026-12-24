import { ControlChart } from "glowyx-ui";

const degrees = [4.1, 4.4, 3.8, 4.0, 4.3, 4.6, 4.9, 5.1, 5.4, 5.8, 6.3, 5.2, 4.5, 4.2];
const readings = degrees.map((temperature, i) => ({ time: `${i + 6}:00`, temperature }));

export default function ControlChartGiven() {
  return (
    <ControlChart
      data={readings}
      index="time"
      valueKey="temperature"
      limits={{ center: 4.5, low: 3, high: 6 }}
      signals={["outside", "trend"]}
      valueLabel="Temperature"
      limitLabels={{ center: "Target" }}
      format={{ style: "unit", unit: "celsius" }}
      label="Temperature of the cold store"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
