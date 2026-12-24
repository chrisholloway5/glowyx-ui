import { TornadoChart } from "glowyx-ui";

const risks = [
  { risk: "Supplier is late", low: 92, high: 61 },
  { risk: "Key person leaves", low: 88, high: 70 },
  { risk: "Second team helps", low: 104, high: 118 },
  { risk: "Scope grows", low: 101, high: 84 },
];

export default function TornadoChartOneSide() {
  return (
    <TornadoChart
      data={risks}
      index="risk"
      lowKey="low"
      highKey="high"
      base={100}
      lowLabel="A little"
      highLabel="A lot"
      label="Features done by June"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
