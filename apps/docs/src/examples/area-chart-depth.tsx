import { AreaChart } from "glowyx-ui";

const book = [
  { price: 98.2, bids: 640, asks: null },
  { price: 98.6, bids: 520, asks: null },
  { price: 99.1, bids: 310, asks: null },
  { price: 99.5, bids: 180, asks: null },
  { price: 99.8, bids: 60, asks: null },
  { price: 100.2, bids: null, asks: 80 },
  { price: 100.5, bids: null, asks: 210 },
  { price: 101.1, bids: null, asks: 330 },
  { price: 101.4, bids: null, asks: 560 },
  { price: 101.9, bids: null, asks: 720 },
];

export default function AreaChartDepth() {
  return (
    <AreaChart
      data={book}
      index="price"
      indexScale="number"
      series={[
        { key: "bids", label: "Buying", color: "var(--chart-4)" },
        { key: "asks", label: "Selling", color: "var(--chart-2)" },
      ]}
      layout="overlaid"
      curve="step"
      indexAxis={{ title: "Price in dollars" }}
      label="Open orders by price"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
