import { BoxPlot } from "glowyx-ui";

// As a database gives them, without the 3,900 requests behind them.
const pages = [
  { label: "Home", low: 80, q1: 120, median: 150, q3: 210, high: 330, count: 1800 },
  { label: "Search", low: 140, q1: 230, median: 310, q3: 420, high: 690, count: 940 },
  { label: "Product", low: 95, q1: 160, median: 190, q3: 260, high: 400, count: 720 },
  { label: "Checkout", low: 180, q1: 260, median: 340, q3: 480, high: 760, count: 440 },
];

export default function BoxPlotStats() {
  return (
    <BoxPlot
      stats={pages}
      width="count"
      orientation="horizontal"
      baseline="zero"
      indexLabel="Page"
      format={{ style: "unit", unit: "millisecond" }}
      label="Response time by page"
      description="Boxes are wider for pages with more requests."
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
