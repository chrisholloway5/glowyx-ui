import { TornadoChart } from "glowyx-ui";

const assumptions = [
  { name: "Interest rate", low: 1420, high: 1890, rateLow: "3%", rateHigh: "6%" },
  { name: "Deposit", low: 1810, high: 1480, rateLow: "€40K", rateHigh: "€90K" },
  { name: "Years to pay", low: 1790, high: 1530, rateLow: "20", rateHigh: "30" },
  { name: "Insurance", low: 1605, high: 1690, rateLow: "€25", rateHigh: "€110" },
];

export default function TornadoChartInputs() {
  return (
    <TornadoChart
      data={assumptions}
      index="name"
      lowKey="low"
      highKey="high"
      lowInputKey="rateLow"
      highInputKey="rateHigh"
      base={1640}
      baseLabel="As planned"
      labels="inputs"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      axisFormat={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Monthly cost of the house"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
