import { BulletChart } from "glowyx-ui";

const figures = [
  {
    name: "Revenue",
    value: 275_000,
    target: 250_000,
    ranges: [150_000, 225_000, 300_000],
    format: { style: "currency", currency: "USD", notation: "compact" } as const,
  },
  {
    name: "Profit margin",
    value: 0.22,
    target: 0.26,
    ranges: [0.15, 0.22, 0.3],
    format: { style: "percent" } as const,
  },
  { name: "New customers", value: 1650, target: 1500, ranges: [1000, 1400, 2000] },
];

export default function BulletChartOwnScales() {
  return (
    <BulletChart
      label="This quarter"
      data={figures}
      index="name"
      valueKey="value"
      targetKey="target"
      bandsKey="ranges"
      formatKey="format"
      indexLabel="Figure"
      locale="en-US"
      className="max-w-xl"
    />
  );
}
