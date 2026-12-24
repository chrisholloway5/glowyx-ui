import { AreaChart } from "glowyx-ui";

const load = [
  { hour: "08", load: 34 },
  { hour: "09", load: 58 },
  { hour: "10", load: 71 },
  { hour: "11", load: 83 },
  { hour: "12", load: 77 },
  { hour: "13", load: 64 },
];

export default function ChartAnnotationsLimits() {
  return (
    <AreaChart
      data={load}
      index="hour"
      series={[{ key: "load", label: "Load" }]}
      annotations={[
        { type: "band", axis: "value", from: 70, to: 85, label: "Busy", tone: "warning" },
        { type: "band", axis: "value", from: 85, to: 100, label: "Overloaded", tone: "error" },
      ]}
      format={{ style: "unit", unit: "percent" }}
      label="Load of the server"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
