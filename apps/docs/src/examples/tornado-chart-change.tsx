import { TornadoChart } from "glowyx-ui";

const parts = [
  { part: "Wind", low: 52, high: 71 },
  { part: "Battery age", low: 66, high: 55 },
  { part: "Load", low: 67, high: 57 },
  { part: "Temperature", low: 58, high: 64 },
  { part: "Tyre pressure", low: 60, high: 63 },
];

export default function TornadoChartChange() {
  return (
    <TornadoChart
      data={parts}
      index="part"
      lowKey="low"
      highKey="high"
      base={62}
      measure="change"
      min={-12}
      max={12}
      format={{ style: "unit", unit: "kilometer" }}
      label="Range of the electric bike"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
