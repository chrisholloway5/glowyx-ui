import { BarChart } from "glowyx-ui";

const weeks = [
  { week: "W1", change: 124 },
  { week: "W2", change: 86 },
  { week: "W3", change: -42 },
  { week: "W4", change: 18 },
  { week: "W5", change: -97 },
  { week: "W6", change: 55 },
  { week: "W7", change: 140 },
  { week: "W8", change: -12 },
];

export default function BarChartSign() {
  return (
    <BarChart
      data={weeks}
      index="week"
      series={[{ key: "change", label: "Net subscribers" }]}
      label="Subscribers won and lost by week"
      colorBy="sign"
      labels="outside"
      format={{ signDisplay: "exceptZero" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
